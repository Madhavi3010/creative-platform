import {strToU8,zipSync} from 'fflate';
import {Component,inject} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {ActivatedRoute,RouterLink} from '@angular/router';
import {Workspace} from '../../core/workspace';

@Component({standalone:true,imports:[CommonModule,FormsModule,RouterLink],templateUrl:'customers.html'})
export class CustomersComponent {
 w=inject(Workspace);http=this.w.http;url='/api/customers';
 rows:any[]=[];c:any;edit=false;q='';by='Customer Name';msg='';busy=false;
 tabs=['Customer Details','Customer Locations','Customer Contacts'];tab=0;
 address=['Address','Address 2','City','Country','State','Zip','Phone #','Mobile #','E-Mail','Currency'];
 locationFields=['Location',...this.address];
 contact=['Name','Job Title','Phone #','Mobile #','E-Mail'];
 cols=['Customer Name','Short Name','Customer Code','City','State','Country'];
 constructor(){const t=inject(ActivatedRoute).snapshot.queryParams['tab'];this.tab=t==='Client Contacts'?2:t==='Customer Locations'?1:0;this.load()}
 load(id?:number){this.http.get<any[]>(this.url).subscribe({next:r=>{this.rows=r;this.open(r.find(x=>x.id===id)||r[0])},error:()=>this.msg='Customer access denied or unavailable.'})}
 open(row:any){this.edit=false;this.c=structuredClone(row);if(row){this.c.profile.locations??=[];this.c.profile.contacts??=[]}}
 start(copy=false){this.open(copy?{name:this.c.name+' (copy)',profile:this.c.profile}:{name:'',profile:{}});this.edit=true;this.msg=''}
 values(x:any){return [x.name,x.profile.short,x.code,x.profile.City,x.profile.State,x.profile.Country].map(v=>String(v??''))}
 visible(){return this.rows.filter(x=>this.values(x)[this.cols.indexOf(this.by)].toLowerCase().includes(this.q.trim().toLowerCase()))}
 get list(){return this.tab===1?this.c.profile.locations:this.c.profile.contacts}
 save(){this.busy=true;this.http.post<any>(this.url,this.c).subscribe({next:x=>{this.busy=false;this.msg='Customer saved.';this.q='';this.load(x.id)},error:()=>{this.busy=false;this.msg='Save failed. Check customer name and edit access.'}})}
 remove(){if(confirm('Delete '+this.c.name+'? A linked customer will be deactivated.'))this.http.delete<any>(this.url+'/'+this.c.id).subscribe({next:x=>{this.msg=x.linked?'Customer deactivated.':'Customer deleted.';this.load()},error:()=>this.msg='Unable to delete customer.'})}
 export(){
  const xml=(s:string)=>strToU8('<?xml version="1.0" encoding="UTF-8"?>'+s);
  const rows=[this.cols,...this.visible().map(x=>this.values(x))].map(r=>'<row>'+r.map(s=>'<c t="inlineStr"><is><t>'+s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')+'</t></is></c>').join('')+'</row>').join('');
  const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const link=(type:string,target:string)=>xml('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/'+type+'" Target="'+target+'"/></Relationships>');
  const bytes=zipSync({
   '[Content_Types].xml':xml('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'),
   '_rels/.rels':link('officeDocument','xl/workbook.xml'),
   'xl/workbook.xml':xml('<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets><sheet name="Customers" sheetId="1" r:id="rId1"/></sheets></workbook>'),
   'xl/_rels/workbook.xml.rels':link('worksheet','worksheets/sheet1.xml'),
   'xl/worksheets/sheet1.xml':xml('<worksheet xmlns="'+ns+'"><cols><col min="1" max="6" width="25" customWidth="1"/></cols><sheetData>'+rows+'</sheetData></worksheet>')
  });
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));a.download='Customers.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
}
