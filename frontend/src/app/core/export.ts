import {strToU8,zipSync} from 'fflate';
export function excel(name:string,data:string[][]){
  const xml=(s:string)=>strToU8('<?xml version="1.0" encoding="UTF-8"?>'+s);
  const rows=data.map(r=>'<row>'+r.map(s=>'<c t="inlineStr"><is><t>'+s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')+'</t></is></c>').join('')+'</row>').join('');
  const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const link=(type:string,target:string)=>xml('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/'+type+'" Target="'+target+'"/></Relationships>');
  const bytes=zipSync({
   '[Content_Types].xml':xml('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'),
   '_rels/.rels':link('officeDocument','xl/workbook.xml'),
   'xl/workbook.xml':xml('<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets></workbook>'),
   'xl/_rels/workbook.xml.rels':link('worksheet','worksheets/sheet1.xml'),
   'xl/worksheets/sheet1.xml':xml('<worksheet xmlns="'+ns+'"><cols><col min="1" max="14" width="25" customWidth="1"/></cols><sheetData>'+rows+'</sheetData></worksheet>')
  });
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));a.download=name+'.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
