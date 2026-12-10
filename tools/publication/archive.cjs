'use strict';
// Read preserved ZIP members with Node built-ins. No network or scientific calculation.
const fs=require('node:fs'),zlib=require('node:zlib');
function member(file,name){
 const b=fs.readFileSync(file);let end=-1;
 for(let i=b.length-22;i>=Math.max(0,b.length-65557);i--)if(b.readUInt32LE(i)===0x06054b50){end=i;break;}
 if(end<0)throw Error('Invalid ZIP central directory');
 const count=b.readUInt16LE(end+10);let p=b.readUInt32LE(end+16);
 for(let i=0;i<count;i++){
  if(b.readUInt32LE(p)!==0x02014b50)throw Error('Invalid ZIP entry');
  const method=b.readUInt16LE(p+10),compressed=b.readUInt32LE(p+20),size=b.readUInt32LE(p+24),n=b.readUInt16LE(p+28),extra=b.readUInt16LE(p+30),comment=b.readUInt16LE(p+32),offset=b.readUInt32LE(p+42);
  const entry=b.toString('utf8',p+46,p+46+n);p+=46+n+extra+comment;
  if(entry!==name)continue;
  if(b.readUInt32LE(offset)!==0x04034b50)throw Error('Invalid local ZIP header');
  const start=offset+30+b.readUInt16LE(offset+26)+b.readUInt16LE(offset+28),data=b.subarray(start,start+compressed);
  const output=method===0?Buffer.from(data):method===8?zlib.inflateRawSync(data):null;
  if(!output||output.length!==size)throw Error('Unsupported or corrupt ZIP member');return output;
 }
 throw Error('Missing archived member '+name);
}
module.exports={member};
