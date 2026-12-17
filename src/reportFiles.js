import {exportCsv} from './importCsv.js';
import {deduction,rateFor} from './domain.js';
export function reportRows(trips,{includeNotes=false}={}){
 return trips.map(t=>({Date:t.date,From:t.from,To:t.to,Miles:Number(t.miles).toFixed(3),Category:t.category,Entity:t.entity||'',Purpose:t.purpose||'',...(includeNotes?{Notes:t.notes||''}:{}),Rate:rateFor(t.category,t.date),EstimatedDeduction:deduction(t.miles,t.category,t.date).toFixed(2),GPSGaps:t.gpsGaps||0}));
}
export function csvReport(trips,options){return exportCsv(reportRows(trips,options));}
const ascii=s=>String(s??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[\u2010-\u2015]/g,'-').replace(/[\u2018\u2019]/g,"'").replace(/[\u201c\u201d]/g,'"').replace(/[^\x20-\x7e]/g,'?');
const esc=s=>ascii(s).replace(/([\\()])/g,'\\$1');
function wrap(value,width=90){const lines=[];let s=ascii(value);while(s.length>width){let i=s.lastIndexOf(' ',width);if(i<1)i=width;lines.push(s.slice(0,i));s=s.slice(i).trimStart()}lines.push(s);return lines;}
export function pdfReport(trips,{label='Mileage report',includeNotes=false,destination='Accountant'}={}){
 const miles=trips.reduce((n,t)=>n+Number(t.miles),0),total=trips.reduce((n,t)=>n+Number(deduction(t.miles,t.category,t.date).toFixed(2)),0);
 const lines=[label,'Prepared for: '+destination, 'Trips: '+trips.length+' | Total miles: '+miles.toFixed(3)+' | Estimated deduction: $'+total.toFixed(2),'Estimated mileage deduction is not tax savings or reimbursement. Eligibility varies.',''];
 for(const t of reportRows(trips,{includeNotes}))lines.push(...wrap(t.Date+' | '+t.Category+' | '+t.Miles+' mi | '+t.Entity),...wrap(t.From+' -> '+t.To),...wrap('Purpose: '+t.Purpose+' | Rate: $'+t.Rate+' | Est. $'+t.EstimatedDeduction+(t.GPSGaps?' | GPS gaps: '+t.GPSGaps:'')),...(includeNotes&&t.Notes?wrap('Notes: '+t.Notes):[]),'');
 const pages=[];for(let i=0;i<lines.length;i+=46)pages.push(lines.slice(i,i+46));
 const objs=['<< /Type /Catalog /Pages 2 0 R >>','', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
 const kids=[];
 pages.forEach((page,i)=>{const pid=objs.length+1,cid=pid+1;kids.push(pid+' 0 R');objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents '+cid+' 0 R >>');const stream='BT /F1 17 Tf 38 754 Td (MileVault Pro) Tj /F1 10 Tf 0 -23 Td '+page.map(l=>'('+esc(l)+') Tj 0 -14 Td').join('\n')+' ET\nBT /F1 9 Tf 38 28 Td (Page '+(i+1)+' of '+pages.length+') Tj ET';objs.push('<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream')});
 objs[1]='<< /Type /Pages /Count '+kids.length+' /Kids ['+kids.join(' ')+'] >>';
 let pdf='%PDF-1.4\n',offsets=[0];objs.forEach((s,i)=>{offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+s+'\nendobj\n'});const xref=pdf.length;pdf+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';return new Blob([pdf],{type:'application/pdf'});
}
export function downloadFile(file){const url=URL.createObjectURL(file);const a=document.createElement('a');a.href=url;a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
