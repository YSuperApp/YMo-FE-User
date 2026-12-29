const assert=require('node:assert/strict'),{test}=require('node:test');
const {customerNoticeSections,notificationTime}=require('../src/features/notifications/notification-sections.ts');
const now=new Date('2026-12-29T18:00:00Z');
const items=[
 {id:'older',createdAt:'2026-12-28T16:00:00Z',readAt:null},
 {id:'today-read',createdAt:'2026-12-29T18:00:00Z',readAt:'2026-12-29T18:01:00Z'},
 {id:'today-unread',createdAt:'2026-12-29T17:30:00Z',readAt:null},
 {id:'yesterday',createdAt:'2026-12-29T16:59:00Z',readAt:null},
];
test('notification groups use Vietnam dates and order days and rows newest first without mutating the inbox',()=>{
 const before=JSON.stringify(items),groups=customerNoticeSections(items,false,now);
 assert.deepEqual(groups.map(g=>g.date),['2026-12-30','2026-12-29','2026-12-28']);
 assert.deepEqual(groups.map(g=>g.title),['Hôm nay','Hôm qua','28/12/2026']);
 assert.deepEqual(groups[0].data.map(n=>n.id),['today-read','today-unread']);
 assert.equal(notificationTime(items[2].createdAt),'00:30');assert.equal(JSON.stringify(items),before);
});
test('unread filter excludes read rows and does not retain empty day sections',()=>{
 const groups=customerNoticeSections(items,true,now);
 assert.deepEqual(groups[0].data.map(n=>n.id),['today-unread']);
 assert.deepEqual(customerNoticeSections([items[1]],true,now),[]);
});
