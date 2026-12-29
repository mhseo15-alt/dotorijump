/* =========================================================
   Zero-dependency offline Excel (.xlsx) & CSV/TSV I/O
   - Reads .xlsx (ZIP + DecompressionStream deflate-raw + XML)
   - Reads .csv / .tsv / .txt (UTF-8 BOM / EUC-KR fallback)
   - Writes real .xlsx (ZIP STORE + OpenXML) for templates & exports
   - Writes UTF-8 BOM .csv for universal Excel compatibility
   ========================================================= */
(function (global) {
  'use strict';

  const textDecoderUtf8 = new TextDecoder('utf-8');
  const textEncoderUtf8 = new TextEncoder();

  // ---------- CRC32 table for ZIP writer ----------
  const CRC_TABLE = (function () {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
      t[i] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  function escapeXml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function colLettersToIndex(letters) {
    let idx = 0;
    for (let i = 0; i < letters.length; i++) {
      idx = idx * 26 + (letters.charCodeAt(i) - 64);
    }
    return idx - 1;
  }

  function indexToColLetters(index) {
    let n = index + 1;
    let s = '';
    while (n > 0) {
      const rem = (n - 1) % 26;
      s = String.fromCharCode(65 + rem) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  }

  // ---------- ZIP Reader (Central Directory) ----------
  function findEndOfCentralDirectory(view) {
    const len = view.byteLength;
    const minOffset = Math.max(0, len - 65557);
    for (let i = len - 22; i >= minOffset; i--) {
      if (view.getUint32(i, true) === 0x06054b50) {
        return i;
      }
    }
    return -1;
  }

  async function unzipEntries(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const view = new DataView(arrayBuffer);
    const eocd = findEndOfCentralDirectory(view);
    if (eocd < 0) {
      throw new Error('올바른 .xlsx(ZIP) 파일이 아닙니다.');
    }

    const totalEntries = view.getUint16(eocd + 10, true);
    let cdOffset = view.getUint32(eocd + 16, true);
    const entries = new Map();

    for (let i = 0; i < totalEntries; i++) {
      if (view.getUint32(cdOffset, true) !== 0x02014b50) break;
      const method = view.getUint16(cdOffset + 10, true);
      const compSize = view.getUint32(cdOffset + 20, true);
      const nameLen = view.getUint16(cdOffset + 28, true);
      const extraLen = view.getUint16(cdOffset + 30, true);
      const commentLen = view.getUint16(cdOffset + 32, true);
      const localHeaderOffset = view.getUint32(cdOffset + 42, true);

      const nameBytes = bytes.subarray(cdOffset + 46, cdOffset + 46 + nameLen);
      const name = textDecoderUtf8.decode(nameBytes).replace(/\\/g, '/');

      entries.set(name, { method, compSize, localHeaderOffset });
      cdOffset += 46 + nameLen + extraLen + commentLen;
    }

    async function readText(name) {
      const entry = entries.get(name) || entries.get(name.replace(/^\//, ''));
      if (!entry) return null;
      const lh = entry.localHeaderOffset;
      if (view.getUint32(lh, true) !== 0x04034b50) {
        throw new Error('ZIP 내부 헤더가 손상되었습니다.');
      }
      const nameLen = view.getUint16(lh + 26, true);
      const extraLen = view.getUint16(lh + 28, true);
      const dataStart = lh + 30 + nameLen + extraLen;
      const raw = bytes.subarray(dataStart, dataStart + entry.compSize);

      if (entry.method === 0) {
        return textDecoderUtf8.decode(raw);
      }
      if (entry.method === 8) {
        if (typeof DecompressionStream === 'undefined') {
          throw new Error('이 브라우저는 압축된 .xlsx 읽기를 지원하지 않습니다. 최신 크롬/엣지 브라우저를 사용하거나 .csv 파일로 저장해 주세요.');
        }
        const ds = new DecompressionStream('deflate-raw');
        const decompressedStream = new Blob([raw]).stream().pipeThrough(ds);
        const buf = await new Response(decompressedStream).arrayBuffer();
        return textDecoderUtf8.decode(new Uint8Array(buf));
      }
      throw new Error('지원하지 않는 .xlsx 압축 방식입니다. .csv로 저장해 올려주세요.');
    }

    return { entries, readText };
  }

  function parseXml(xmlText) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlText, 'application/xml');
    if (doc.querySelector('parsererror')) {
      throw new Error('엑셀 XML 데이터를 읽지 못했습니다.');
    }
    return doc;
  }

  function getTextFromElements(parent, tagName) {
    const nodes = parent.getElementsByTagName(tagName);
    let out = '';
    for (let i = 0; i < nodes.length; i++) {
      out += nodes[i].textContent || '';
    }
    return out;
  }

  async function parseXlsx(arrayBuffer) {
    const header = new Uint8Array(arrayBuffer.slice(0, 4));
    // Detect legacy binary .xls (OLE2 compound file)
    if (header[0] === 0xd0 && header[1] === 0xcf && header[2] === 0x11 && header[3] === 0xe0) {
      throw new Error('구버전 엑셀(.xls) 형식입니다. Excel에서 "다른 이름으로 저장 → Excel 통합 문서(.xlsx)" 또는 "CSV UTF-8(.csv)"로 저장한 뒤 다시 올려주세요.');
    }

    const zip = await unzipEntries(arrayBuffer);

    // 1. Parse shared strings
    const sharedStrings = [];
    const ssXml = await zip.readText('xl/sharedStrings.xml');
    if (ssXml) {
      const ssDoc = parseXml(ssXml);
      const siNodes = ssDoc.getElementsByTagName('si');
      for (let i = 0; i < siNodes.length; i++) {
        const si = siNodes[i];
        // Collect <t> excluding phonetic <rPh>
        let text = '';
        const children = si.childNodes;
        for (let j = 0; j < children.length; j++) {
          const node = children[j];
          if (node.nodeType !== 1) continue;
          if (node.localName === 't') {
            text += node.textContent || '';
          } else if (node.localName === 'r') {
            text += getTextFromElements(node, 't');
          }
        }
        sharedStrings.push(text);
      }
    }

    // 2. Locate first worksheet path
    let sheetPath = 'xl/worksheets/sheet1.xml';
    let sheetName = 'Sheet1';
    const wbXml = await zip.readText('xl/workbook.xml');
    const relsXml = await zip.readText('xl/_rels/workbook.xml.rels');

    if (wbXml && relsXml) {
      const wbDoc = parseXml(wbXml);
      const relsDoc = parseXml(relsXml);
      const relMap = new Map();
      const relNodes = relsDoc.getElementsByTagName('Relationship');
      for (let i = 0; i < relNodes.length; i++) {
        const id = relNodes[i].getAttribute('Id');
        const target = relNodes[i].getAttribute('Target') || '';
        relMap.set(id, target);
      }
      const sheets = wbDoc.getElementsByTagName('sheet');
      if (sheets.length > 0) {
        const first = sheets[0];
        sheetName = first.getAttribute('name') || 'Sheet1';
        const rId = first.getAttribute('r:id') || first.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
        let target = relMap.get(rId);
        if (target) {
          target = target.replace(/^\/+/, '');
          sheetPath = target.startsWith('xl/') ? target : 'xl/' + target;
        }
      }
    }

    let sheetXml = await zip.readText(sheetPath);
    if (!sheetXml) {
      // Fallback: find first sheet*.xml in zip
      for (const name of zip.entries.keys()) {
        if (/^xl\/worksheets\/sheet\d+\.xml$/i.test(name)) {
          sheetXml = await zip.readText(name);
          break;
        }
      }
    }
    if (!sheetXml) {
      throw new Error('엑셀 파일 안에서 시트 데이터를 찾지 못했습니다.');
    }

    // 3. Parse rows and cells
    const sheetDoc = parseXml(sheetXml);
    const rowNodes = sheetDoc.getElementsByTagName('row');
    const rows = [];
    let maxCols = 0;

    for (let i = 0; i < rowNodes.length; i++) {
      const rowNode = rowNodes[i];
      const cellNodes = rowNode.getElementsByTagName('c');
      const rowArr = [];
      let nextCol = 0;

      for (let j = 0; j < cellNodes.length; j++) {
        const c = cellNodes[j];
        const ref = c.getAttribute('r') || '';
        const colMatch = ref.match(/^([A-Z]+)/i);
        const colIdx = colMatch ? colLettersToIndex(colMatch[1].toUpperCase()) : nextCol;
        nextCol = colIdx + 1;

        const type = c.getAttribute('t') || '';
        let val = '';

        if (type === 's') {
          const vNode = c.getElementsByTagName('v')[0];
          const idx = vNode ? parseInt(vNode.textContent, 10) : -1;
          val = (idx >= 0 && idx < sharedStrings.length) ? sharedStrings[idx] : '';
        } else if (type === 'inlineStr') {
          const isNode = c.getElementsByTagName('is')[0];
          val = isNode ? getTextFromElements(isNode, 't') : '';
        } else if (type === 'str') {
          const vNode = c.getElementsByTagName('v')[0];
          val = vNode ? (vNode.textContent || '') : '';
        } else if (type === 'b') {
          const vNode = c.getElementsByTagName('v')[0];
          val = (vNode && vNode.textContent === '1') ? 'TRUE' : 'FALSE';
        } else {
          const vNode = c.getElementsByTagName('v')[0];
          val = vNode ? (vNode.textContent || '') : '';
        }

        rowArr[colIdx] = String(val).trim();
        if (colIdx + 1 > maxCols) maxCols = colIdx + 1;
      }

      // Skip completely empty rows
      if (rowArr.some(cell => cell !== undefined && cell !== '')) {
        rows.push(rowArr);
      }
    }

    // Normalize row lengths
    const normalized = rows.map(r => {
      const out = [];
      for (let c = 0; c < maxCols; c++) out.push(r[c] == null ? '' : r[c]);
      return out;
    });

    return { sheetName, rows: normalized };
  }

  // ---------- CSV / TSV Reader (UTF-8 & EUC-KR fallback) ----------
  function parseDelimitedText(text, forceDelimiter) {
    const clean = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const firstLine = clean.split('\n').find(l => l.trim().length > 0) || '';
    let delim = forceDelimiter;
    if (!delim) {
      const tabs = (firstLine.match(/\t/g) || []).length;
      const commas = (firstLine.match(/,/g) || []).length;
      const semis = (firstLine.match(/;/g) || []).length;
      if (tabs >= commas && tabs >= semis && tabs > 0) delim = '\t';
      else if (semis > commas && semis > 0) delim = ';';
      else delim = ',';
    }

    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;

    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      if (inQuotes) {
        if (ch === '"') {
          if (clean[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === delim) {
          row.push(field.trim());
          field = '';
        } else if (ch === '\n') {
          row.push(field.trim());
          if (row.some(v => v !== '')) rows.push(row);
          row = [];
          field = '';
        } else {
          field += ch;
        }
      }
    }
    row.push(field.trim());
    if (row.some(v => v !== '')) rows.push(row);

    const maxCols = rows.reduce((m, r) => Math.max(m, r.length), 0);
    const normalized = rows.map(r => {
      const out = r.slice();
      while (out.length < maxCols) out.push('');
      return out;
    });

    return { sheetName: 'CSV', rows: normalized };
  }

  function decodeTextBuffer(buffer) {
    const bytes = new Uint8Array(buffer);
    // Check UTF-8 BOM
    if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
      return textDecoderUtf8.decode(bytes);
    }
    // Try strict UTF-8 first
    try {
      const strict = new TextDecoder('utf-8', { fatal: true });
      return strict.decode(bytes);
    } catch (_) {
      // Fallback to EUC-KR for Korean Windows Excel CSV exports
      try {
        const eucKr = new TextDecoder('euc-kr');
        return eucKr.decode(bytes);
      } catch (__) {
        return textDecoderUtf8.decode(bytes);
      }
    }
  }

  async function readSpreadsheetFile(file) {
    const name = (file.name || '').toLowerCase();
    const buffer = await file.arrayBuffer();

    if (name.endsWith('.xlsx') || name.endsWith('.xlsm')) {
      return await parseXlsx(buffer);
    }
    if (name.endsWith('.xls')) {
      throw new Error('구버전 엑셀(.xls) 형식입니다. Excel에서 "다른 이름으로 저장 → Excel 통합 문서(.xlsx)" 또는 "CSV(.csv)"로 저장 후 다시 첨부해 주세요.');
    }
    if (name.endsWith('.csv') || name.endsWith('.tsv') || name.endsWith('.txt')) {
      const text = decodeTextBuffer(buffer);
      return parseDelimitedText(text, name.endsWith('.tsv') ? '\t' : null);
    }
    // Fallback: sniff ZIP signature for .xlsx
    const sig = new Uint8Array(buffer.slice(0, 2));
    if (sig[0] === 0x50 && sig[1] === 0x4b) {
      return await parseXlsx(buffer);
    }
    const text = decodeTextBuffer(buffer);
    return parseDelimitedText(text, null);
  }

  // ---------- Minimal ZIP STORE Builder for real .xlsx export ----------
  function buildZip(files) {
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const file of files) {
      const nameBytes = textEncoderUtf8.encode(file.name);
      const dataBytes = typeof file.data === 'string' ? textEncoderUtf8.encode(file.data) : file.data;
      const crc = crc32(dataBytes);
      const size = dataBytes.length;

      // Local file header (30 bytes + name)
      const lh = new Uint8Array(30 + nameBytes.length);
      const lhv = new DataView(lh.buffer);
      lhv.setUint32(0, 0x04034b50, true);
      lhv.setUint16(4, 20, true);
      lhv.setUint16(6, 0x0800, true); // UTF-8 filename flag
      lhv.setUint16(8, 0, true); // STORE
      lhv.setUint16(10, 0, true);
      lhv.setUint16(12, 0x5421, true);
      lhv.setUint32(14, crc, true);
      lhv.setUint32(18, size, true);
      lhv.setUint32(22, size, true);
      lhv.setUint16(26, nameBytes.length, true);
      lhv.setUint16(28, 0, true);
      lh.set(nameBytes, 30);

      localParts.push(lh, dataBytes);

      // Central directory header (46 bytes + name)
      const cd = new Uint8Array(46 + nameBytes.length);
      const cdv = new DataView(cd.buffer);
      cdv.setUint32(0, 0x02014b50, true);
      cdv.setUint16(4, 20, true);
      cdv.setUint16(6, 20, true);
      cdv.setUint16(8, 0x0800, true);
      cdv.setUint16(10, 0, true);
      cdv.setUint16(12, 0, true);
      cdv.setUint16(14, 0x5421, true);
      cdv.setUint32(16, crc, true);
      cdv.setUint32(20, size, true);
      cdv.setUint32(24, size, true);
      cdv.setUint16(28, nameBytes.length, true);
      cdv.setUint16(30, 0, true);
      cdv.setUint16(32, 0, true);
      cdv.setUint16(34, 0, true);
      cdv.setUint16(36, 0, true);
      cdv.setUint32(38, 0, true);
      cdv.setUint32(42, offset, true);
      cd.set(nameBytes, 46);

      centralParts.push(cd);
      offset += lh.length + size;
    }

    const cdSize = centralParts.reduce((s, p) => s + p.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob([...localParts, ...centralParts, eocd], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
  }

  function createXlsxBlob(rows, sheetName = '학생명단') {
    const safeSheet = escapeXml(String(sheetName).replace(/[\\/?*[\]:]/g, '').slice(0, 31) || 'Sheet1');
    let sheetDataXml = '';
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      sheetDataXml += `<row r="${r + 1}">`;
      for (let c = 0; c < row.length; c++) {
        const val = row[c];
        if (val === '' || val == null) continue;
        const ref = `${indexToColLetters(c)}${r + 1}`;
        if (typeof val === 'number' && Number.isFinite(val)) {
          sheetDataXml += `<c r="${ref}"><v>${val}</v></c>`;
        } else {
          sheetDataXml += `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(val)}</t></is></c>`;
        }
      }
      sheetDataXml += '</row>';
    }

    const files = [
      {
        name: '[Content_Types].xml',
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`
      },
      {
        name: '_rels/.rels',
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`
      },
      {
        name: 'xl/workbook.xml',
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="${safeSheet}" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>`
      },
      {
        name: 'xl/_rels/workbook.xml.rels',
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`
      },
      {
        name: 'xl/styles.xml',
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="1"><font><sz val="11"/><name val="Malgun Gothic"/></font></fonts>
  <fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>
  <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellXfs>
</styleSheet>`
      },
      {
        name: 'xl/worksheets/sheet1.xml',
        data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>${sheetDataXml}</sheetData>
</worksheet>`
      }
    ];

    return buildZip(files);
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function downloadXlsx(rows, filename, sheetName) {
    const blob = createXlsxBlob(rows, sheetName);
    downloadBlob(blob, filename.endsWith('.xlsx') ? filename : filename + '.xlsx');
  }

  function downloadCsv(rows, filename) {
    const escapeCell = (v) => {
      const s = String(v == null ? '' : v);
      if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
      return s;
    };
    const csv = '\uFEFF' + rows.map(r => r.map(escapeCell).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    downloadBlob(blob, filename.endsWith('.csv') ? filename : filename + '.csv');
  }

  global.XlsxIO = {
    readSpreadsheetFile,
    parseDelimitedText,
    downloadXlsx,
    downloadCsv,
    downloadBlob
  };
})(window);
