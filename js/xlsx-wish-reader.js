/**
 * @fileoverview 브라우저 내장 `DecompressionStream`과 `DOMParser`만 사용하는 무의존 순수 JS `.xlsx` 엑셀 기원 백업 파서.
 * Paimon.moe, Genshin Wish Export, Starward, Snap Hutao 등이 내보내는 `.xlsx` 워크북에서 기원 시트를 추출합니다.
 */

import { normalizePoolKey, parseWishTableRows } from "./wish-engine.js";

/** ZIP 파일 끝부분에서 End-of-Central-Directory(`PK\x05\x06`) 레코드 오프셋을 탐색합니다. */
function findZipEocd(view, bytes) {
  const minOffset = Math.max(0, bytes.length - 65557);
  for (let i = bytes.length - 22; i >= minOffset; i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) {
      return i;
    }
  }
  return -1;
}

/** `ArrayBuffer` 형태의 ZIP 아카이브를 엔트리 경로별 `Uint8Array` 맵으로 압축 해제합니다. */
async function readZipEntries(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  const view = new DataView(arrayBuffer);
  const eocdOffset = findZipEocd(view, bytes);
  if (eocdOffset === -1) {
    throw new Error("올바른 .xlsx(ZIP) 파일 형식이 아닙니다.");
  }

  const cdOffset = view.getUint32(eocdOffset + 16, true);
  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const decoder = new TextDecoder("utf-8");
  const entries = new Map();

  let ptr = cdOffset;
  for (let i = 0; i < totalEntries && ptr + 46 <= bytes.length; i += 1) {
    if (view.getUint32(ptr, true) !== 0x02014b50) break;
    const method = view.getUint16(ptr + 10, true);
    const compSize = view.getUint32(ptr + 20, true);
    const nameLen = view.getUint16(ptr + 28, true);
    const extraLen = view.getUint16(ptr + 30, true);
    const commentLen = view.getUint16(ptr + 32, true);
    const localHeaderOffset = view.getUint32(ptr + 42, true);
    const name = decoder.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));
    ptr += 46 + nameLen + extraLen + commentLen;

    if (!name.endsWith(".xml") && !name.endsWith(".rels")) continue;
    if (localHeaderOffset + 30 > bytes.length) continue;

    const lfhNameLen = view.getUint16(localHeaderOffset + 26, true);
    const lfhExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + lfhNameLen + lfhExtraLen;
    const slice = bytes.subarray(dataStart, dataStart + compSize);

    if (method === 0) {
      entries.set(name, slice);
    } else if (method === 8) {
      if (typeof DecompressionStream === "undefined") {
        throw new Error("현재 브라우저는 .xlsx 압축 해제를 지원하지 않습니다. JSON 또는 CSV 파일을 이용해 주세요.");
      }
      const stream = new Blob([slice]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      const decompressed = await new Response(stream).arrayBuffer();
      entries.set(name, new Uint8Array(decompressed));
    }
  }
  return entries;
}

/** Excel 열 문자(`A`, `B`, ..., `AA`)를 0 기반 열 인덱스로 변환합니다. */
function excelColToIndex(colRef) {
  let idx = 0;
  for (let i = 0; i < colRef.length; i += 1) {
    idx = idx * 26 + (colRef.charCodeAt(i) - 64);
  }
  return Math.max(0, idx - 1);
}

/** Excel 일련번호 날짜(1900 기준, 예: `45123.5`)를 `YYYY-MM-DD HH:MM:SS` 문자열로 변환합니다. */
function formatExcelSerialDate(serialNum) {
  if (!Number.isFinite(serialNum) || serialNum < 25000 || serialNum > 80000) return "";
  const utcMs = Math.round((serialNum - 25569) * 86400 * 1000);
  const dt = new Date(utcMs);
  if (Number.isNaN(dt.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())} ${pad(dt.getUTCHours())}:${pad(dt.getUTCMinutes())}:${pad(dt.getUTCSeconds())}`;
}

/** `xl/sharedStrings.xml`에서 공유 문자열 배열을 추출합니다. */
function parseSharedStrings(xmlText) {
  if (!xmlText) return [];
  const doc = new DOMParser().parseFromString(xmlText, "application/xml");
  const sis = [...doc.getElementsByTagName("si")];
  return sis.map((si) => {
    const tNodes = [...si.getElementsByTagName("t")];
    return tNodes.map((n) => n.textContent || "").join("");
  });
}

/** 워크시트 XML 1장을 2차원 문자열 배열로 변환합니다. */
function parseWorksheetRows(xmlText, sharedStrings) {
  const doc = new DOMParser().parseFromString(xmlText, "application/xml");
  const rowNodes = [...doc.getElementsByTagName("row")];
  const rows = [];

  for (const rowNode of rowNodes) {
    const cells = [];
    const cellNodes = [...rowNode.getElementsByTagName("c")];
    for (const c of cellNodes) {
      const ref = c.getAttribute("r") || "";
      const colMatch = ref.match(/^([A-Z]+)/i);
      const colIdx = colMatch ? excelColToIndex(colMatch[1].toUpperCase()) : cells.length;
      while (cells.length <= colIdx) cells.push("");

      const type = c.getAttribute("t") || "";
      let val = "";
      if (type === "inlineStr") {
        val = [...c.getElementsByTagName("t")].map((t) => t.textContent || "").join("");
      } else {
        const vNode = c.getElementsByTagName("v")[0];
        const rawV = vNode ? (vNode.textContent || "") : "";
        if (type === "s") {
          const sIdx = Number(rawV);
          val = Number.isInteger(sIdx) && sharedStrings[sIdx] !== undefined ? sharedStrings[sIdx] : "";
        } else if (type === "str" || type === "b" || type === "e") {
          val = rawV;
        } else {
          val = rawV;
        }
      }
      cells[colIdx] = val.trim();
    }
    if (cells.some((x) => x !== "")) rows.push(cells);
  }

  // 시간 열이 Excel 숫자 시리얼(예: 45123.625)로 저장된 경우 문자열 날짜로 보정
  if (rows.length >= 2) {
    const headers = rows[0].map((h) => String(h || "").trim().toLowerCase());
    const timeIdx = headers.findIndex((h) => /^(time|date|datetime|created_at|시간|날짜|일시|획득|时间|時間)/.test(h));
    if (timeIdx !== -1) {
      for (let r = 1; r < rows.length; r += 1) {
        const raw = rows[r][timeIdx] || "";
        if (/^\d+(?:\.\d+)?$/.test(raw)) {
          const formatted = formatExcelSerialDate(Number(raw));
          if (formatted) rows[r][timeIdx] = formatted;
        }
      }
    }
  }

  return rows;
}

/**
 * Excel(`.xlsx`) 워크북 `ArrayBuffer`에서 기원 기록 시트를 모두 파싱해 UID별 그룹 배열로 반환합니다.
 * @param {ArrayBuffer} arrayBuffer
 * @returns {Promise<Array<{ uid: string, list: Array<object> }>>}
 */
export async function parseWishXlsxBuffer(arrayBuffer) {
  const entries = await readZipEntries(arrayBuffer);
  const decoder = new TextDecoder("utf-8");
  const getXml = (path) => {
    const u8 = entries.get(path);
    return u8 ? decoder.decode(u8) : "";
  };

  const sharedStrings = parseSharedStrings(getXml("xl/sharedStrings.xml"));
  const relsXml = getXml("xl/_rels/workbook.xml.rels");
  const workbookXml = getXml("xl/workbook.xml");
  if (!workbookXml) {
    throw new Error("엑셀 파일 내부(xl/workbook.xml)를 읽을 수 없습니다.");
  }

  const relTargetById = new Map();
  if (relsXml) {
    const relsDoc = new DOMParser().parseFromString(relsXml, "application/xml");
    for (const rel of relsDoc.getElementsByTagName("Relationship")) {
      const id = rel.getAttribute("Id") || "";
      const rawTarget = (rel.getAttribute("Target") || "").replace(/\\/g, "/").replace(/^\/+/, "");
      const cleaned = rawTarget.replace(/^\.\//, "");
      const norm = cleaned.startsWith("xl/") ? cleaned : `xl/${cleaned}`;
      if (id) relTargetById.set(id, norm);
    }
  }

  const wbDoc = new DOMParser().parseFromString(workbookXml, "application/xml");
  const sheetList = [...wbDoc.getElementsByTagName("sheet")].map((s, idx) => {
    const name = s.getAttribute("name") || `Sheet${idx + 1}`;
    const rid = s.getAttribute("r:id") || s.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id") || "";
    const path = (rid && relTargetById.get(rid)) || `xl/worksheets/sheet${idx + 1}.xml`;
    return { name, path };
  });

  const mergedByUid = new Map();
  let lastError = null;
  for (const sheet of sheetList) {
    const xml = getXml(sheet.path);
    if (!xml) continue;
    const rows = parseWorksheetRows(xml, sharedStrings);
    if (rows.length < 2) continue;
    const fallbackPoolKey = normalizePoolKey(sheet.name);
    try {
      const groups = parseWishTableRows(rows, { fallbackPoolKey });
      for (const g of groups) {
        const uid = g.uid || "default";
        if (!mergedByUid.has(uid)) mergedByUid.set(uid, []);
        mergedByUid.get(uid).push(...g.list);
      }
    } catch (err) {
      lastError = err;
    }
  }

  const result = [...mergedByUid.entries()]
    .filter(([, list]) => list.length > 0)
    .map(([uid, list]) => ({ uid, list }));

  if (result.length === 0) {
    throw lastError || new Error("엑셀(.xlsx) 시트에서 원신 기원 기록을 찾지 못했습니다.");
  }
  return result;
}
