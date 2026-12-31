const {test}=require('node:test'),assert=require('node:assert/strict');
const {complaintTopics,tripHelpTopics,complaintContentLimit,prepareComplaint,prepareTripHelp,validateComplaintAttachments}=require('../src/features/support/complaint-model.ts');

test('trip support topics describe assistance and preserve the selected topic',()=>{
 assert.equal(tripHelpTopics.length,8);
 assert.equal(new Set(tripHelpTopics.map(t=>t.id)).size,8);
 for(const topic of tripHelpTopics){
  const result=prepareTripHelp(topic.id,'  Tôi cần được hỗ trợ  ');
  assert.equal(result.topic,topic.id);
  assert.equal(result.message,'Tôi cần được hỗ trợ');
  assert(!topic.label.toLowerCase().includes('khiếu nại'));
 }
 assert.throws(()=>prepareTripHelp(null,'Tôi cần được hỗ trợ'));
 assert.throws(()=>prepareTripHelp('driver','Tôi cần được hỗ trợ'));
 assert.throws(()=>prepareTripHelp('driver-contact','abcd'));
 assert.throws(()=>prepareTripHelp('driver-contact','a'.repeat(1001)));
});

test('all eight complaint topics retain their identity in the local draft',()=>{
 assert.equal(complaintTopics.length,8);
 assert.equal(new Set(complaintTopics.map(t=>t.id)).size,8);
 for(const topic of complaintTopics){
  const result=prepareComplaint(topic.id,'  Nội dung khiếu nại  ');
  assert(['trip','payment','technical','feedback'].includes(result.category));
  assert.equal(result.topic,topic.id);
  assert(result.message.endsWith('Nội dung khiếu nại'));
 }
});

test('complaint attachments accept only three bounded JPG/PNG/MP4 files',()=>{
 const file={name:'photo.png',mimeType:'image/png',size:1024};
 assert.doesNotThrow(()=>validateComplaintAttachments([file,{name:'clip.mp4',mimeType:'video/mp4',size:10*1024*1024}]));
 for(const files of [[{...file,size:0}],[{...file,size:10*1024*1024+1}],[{...file,mimeType:'image/svg+xml'}],[{...file,name:'x.exe'}],Array(4).fill(file)])assert.throws(()=>validateComplaintAttachments(files));
});

test('a topic and meaningful content are required, with a 1,000-character message limit',()=>{
 assert.throws(()=>prepareComplaint(null,'Nội dung khiếu nại'));
 assert.throws(()=>prepareComplaint('invalid','Nội dung khiếu nại'));
 assert.throws(()=>prepareComplaint('driver','😊😊a'));
 assert.equal(prepareComplaint('driver','😊😊abc').message,'😊😊abc');
 for(const text of ['','    ','abcd','Nội dung\u0000 lỗi','Nội dung\u202e lỗi'])assert.throws(()=>prepareComplaint('trip',text));
 for(const topic of complaintTopics){
  const limit=complaintContentLimit;
  assert.equal(prepareComplaint(topic.id,'a'.repeat(limit)).message.length,1000);
  assert.throws(()=>prepareComplaint(topic.id,'a'.repeat(limit+1)));
 }
});
