/* (주)미래 금형관리 시스템 — 정비 요청 푸시 알림 (Cloud Functions, 서울 리전)
 *
 *  - 새 정비 요청  → 정비팀 · 관리자(부서 미지정 포함) 휴대폰으로 푸시
 *  - 접수 · 완료 · 반려 → 요청한 사람 휴대폰으로 푸시
 *  앱은 데이터를 records/{store~id} 문서에 저장하므로, store === 'requests' 인 문서의 변화를 봅니다.
 *  푸시를 받을 휴대폰은 앱이 pushTokens/{token} 에 { uid } 로 등록합니다.
 */
const { onDocumentWritten } = require('firebase-functions/v2/firestore');
const { setGlobalOptions, logger } = require('firebase-functions/v2');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getMessaging } = require('firebase-admin/messaging');

initializeApp();
setGlobalOptions({ region: 'asia-northeast3', maxInstances: 5 });
const db = getFirestore();
const URG = { normal: '일반', urgent: '긴급', stop: '생산 중단' };
const DRY = process.env.FUNCTIONS_EMULATOR === 'true'; // 에뮬레이터에서는 실제로 보내지 않고 기록만 남김

const canMaint = u => u.active === true && (u.role === 'admin' || !u.dept || u.dept === '정비');

async function tokensFor(uids) {
  if (!uids.size) return [];
  const snap = await db.collection('pushTokens').get();
  return snap.docs.filter(d => uids.has(d.get('uid'))).map(d => ({ token: d.id, uid: d.get('uid') }));
}

async function send(targets, msg) {
  if (!targets.length) return { sent: 0 };
  const messages = targets.map(t => ({
    token: t.token,
    data: Object.fromEntries(Object.entries(msg).map(([k, v]) => [k, String(v ?? '')])),
    webpush: { headers: { Urgency: 'high', TTL: '86400' } },
    android: { priority: 'high' },
  }));
  if (DRY) { logger.info('PUSH(dry-run)', { to: targets.map(t => t.uid), msg }); return { sent: messages.length, dry: true }; }
  const res = await getMessaging().sendEach(messages);
  // 앱을 지웠거나 알림을 끈 휴대폰의 토큰은 정리
  const dead = [];
  res.responses.forEach((r, i) => {
    const code = r.error?.code || '';
    if (code.includes('registration-token-not-registered') || code.includes('invalid-registration-token') || code.includes('invalid-argument')) dead.push(targets[i].token);
    else if (r.error) logger.warn('push failed', code, r.error.message);
  });
  await Promise.all(dead.map(t => db.collection('pushTokens').doc(t).delete().catch(() => {})));
  return { sent: res.successCount, failed: res.failureCount, removed: dead.length };
}

exports.notifyRequest = onDocumentWritten('records/{id}', async event => {
  const after = event.data?.after?.exists ? event.data.after.data() : null;
  const before = event.data?.before?.exists ? event.data.before.data() : null;
  if (!after || after.store !== 'requests' || after.deleted || !after.data) return;
  const r = after.data, prev = (before && !before.deleted && before.data) || {};
  const id = after.lid || r.id;
  const url = `./index.html#/request/${id}`;

  // 1) 새 요청 → 정비팀
  if (r.status === 'open' && prev.status !== 'open') {
    const users = await db.collection('users').where('active', '==', true).get();
    const uids = new Set(users.docs.filter(d => canMaint(d.data()) && d.id !== r.requesterId).map(d => d.id));
    const res = await send(await tokensFor(uids), {
      title: `정비 요청${r.urgency && r.urgency !== 'normal' ? ' · ' + URG[r.urgency] : ''} — ${r.moldNo}`,
      body: [r.requester, r.machine ? `설비 ${r.machine}` : '', r.desc].filter(Boolean).join(' · ').slice(0, 180),
      url, tag: `req-${id}`, urgency: r.urgency || 'normal', kind: 'new',
    });
    logger.info('new request push', { id, ...res });
    return;
  }
  // 2) 진행 상황 → 요청한 사람
  const label = { accepted: '접수되었습니다', done: '완료되었습니다', rejected: '반려되었습니다' }[r.status];
  if (label && prev.status !== r.status && r.requesterId) {
    const who = r.status === 'accepted' ? r.acceptedBy : r.doneBy;
    const res = await send(await tokensFor(new Set([r.requesterId])), {
      title: `정비 요청이 ${label} — ${r.moldNo}`,
      body: [who ? `담당 ${who}` : '', r.status === 'rejected' && r.rejectReason ? `사유: ${r.rejectReason}` : ''].filter(Boolean).join(' · ') || ' ',
      url, tag: `req-${id}`, urgency: 'normal', kind: r.status,
    });
    logger.info('request status push', { id, status: r.status, ...res });
  }
});
