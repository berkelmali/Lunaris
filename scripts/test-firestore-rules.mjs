/* ==========================================================
   LUNARIS — Firestore Güvenlik Kuralı Testleri
   ----------------------------------------------------------
   Çalıştırma:  npm run test:rules
   (Firestore emülatörünü başlatır, testleri koşar, kapatır.)

   Neden var: kurallar sessizce bozuluyor. Örnekler —
   - istemci "constellationWishes" kullanırken kural "wishes"
     tanımlıyordu; dilek galaksisi canlıda permission-denied alıp
     localStorage'a düştü, kimse fark etmedi.
   - yorum kuralının ilk sürümü, hiç yorumu olmayan gönderiye
     İLK yorumu reddediyordu (yeni[0:0] boş aralığı kurallarda
     değerlendirme hatası verir). Bu test onu yakaladı.

   "demo-" önekli proje kimliği kullanılıyor: gerçek projeye
   hiçbir koşulda bağlanmaz.
   ========================================================== */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const KOK = join(dirname(fileURLToPath(import.meta.url)), '..');
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, getDocs, updateDoc, collection, query, orderBy, limit, arrayUnion, increment, Timestamp, serverTimestamp } from 'firebase/firestore';

const env = await initializeTestEnvironment({
  projectId: 'demo-lunaris',                       // demo- öneki: gerçek projeye ASLA dokunmaz
  firestore: { rules: readFileSync(join(KOK, 'firestore.rules'), 'utf8'), host: '127.0.0.1', port: 8080 }
});

const yorum = (uid, o = {}) => Object.assign({
  id: 'c_' + Math.random().toString(36).slice(2), name: 'Test', text: 'Merhaba',
  photoURL: null, createdAt: new Date().toISOString(), authorUid: uid
}, o);
const mevcut = yorum('yazar', { id: 'c_ilk', text: 'İlk yorum' });

async function kur() {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'wallPosts', 'p1'), { text: 'Gönderi', authorUid: 'yazar', likes: 0, comments: [mevcut] });
    await setDoc(doc(db, 'wallPosts', 'p2'), { text: 'Yorumsuz', authorUid: 'yazar', likes: 0 });
  });
}

const ayse  = () => env.authenticatedContext('ayse').firestore();
const misafir = () => env.unauthenticatedContext().firestore();
const sonuc = [];
async function t(ad, beklenen, fn) {
  await kur();
  try {
    await (beklenen === 'izin' ? assertSucceeds(fn()) : assertFails(fn()));
    sonuc.push(['✓', beklenen.padEnd(5), ad]);
  } catch (e) {
    sonuc.push(['✗', beklenen.padEnd(5), ad + '  ← BEKLENMEYEN: ' + (e.message || e).toString().slice(0, 90)]);
  }
}

// ── İzin verilmesi gerekenler ──
await t('giriş yapmış kullanıcı arrayUnion ile yorum ekler', 'izin',
  () => updateDoc(doc(ayse(), 'wallPosts', 'p1'), { comments: arrayUnion(yorum('ayse')) }));
await t('yorumu olmayan gönderiye ilk yorum', 'izin',
  () => updateDoc(doc(ayse(), 'wallPosts', 'p2'), { comments: arrayUnion(yorum('ayse')) }));
await t('https profil görselli yorum', 'izin',
  () => updateDoc(doc(ayse(), 'wallPosts', 'p1'), { comments: arrayUnion(yorum('ayse', { photoURL: 'https://api.dicebear.com/7.x/bottts/svg?seed=A' })) }));
await t('beğeni artırma (gerileme kontrolü)', 'izin',
  () => updateDoc(doc(ayse(), 'wallPosts', 'p1'), { likes: increment(1) }));
await t('herkes duvarı okuyabilir', 'izin',
  () => getDoc(doc(misafir(), 'wallPosts', 'p1')));

// ── Reddedilmesi gerekenler ──
await t('misafir yorum ekleyemez', 'red',
  () => updateDoc(doc(misafir(), 'wallPosts', 'p1'), { comments: arrayUnion(yorum('ayse')) }));
await t('başkası adına yorum (authorUid taklidi)', 'red',
  () => updateDoc(doc(ayse(), 'wallPosts', 'p1'), { comments: arrayUnion(yorum('yazar')) }));
await t('mevcut yorumu düzenleme', 'red',
  () => updateDoc(doc(ayse(), 'wallPosts', 'p1'), { comments: [Object.assign({}, mevcut, { text: 'ELE GEÇİRİLDİ' }), yorum('ayse')] }));
await t('mevcut yorumu silme', 'red',
  () => updateDoc(doc(ayse(), 'wallPosts', 'p1'), { comments: [] }));
await t('yorumu silip yerine kendininkini koyma', 'red',
  () => updateDoc(doc(ayse(), 'wallPosts', 'p1'), { comments: [yorum('ayse')] }));
await t('tek seferde iki yorum', 'red',
  () => updateDoc(doc(ayse(), 'wallPosts', 'p1'), { comments: arrayUnion(yorum('ayse'), yorum('ayse')) }));
await t('boş yorum metni', 'red',
  () => updateDoc(doc(ayse(), 'wallPosts', 'p1'), { comments: arrayUnion(yorum('ayse', { text: '' })) }));
await t('281 karakterlik yorum', 'red',
  () => updateDoc(doc(ayse(), 'wallPosts', 'p1'), { comments: arrayUnion(yorum('ayse', { text: 'x'.repeat(281) })) }));
await t('yoruma fazladan alan (isAdmin)', 'red',
  () => updateDoc(doc(ayse(), 'wallPosts', 'p1'), { comments: arrayUnion(yorum('ayse', { isAdmin: true })) }));
await t('javascript: görsel URL', 'red',
  () => updateDoc(doc(ayse(), 'wallPosts', 'p1'), { comments: arrayUnion(yorum('ayse', { photoURL: 'javascript:alert(1)' })) }));
await t('http (https değil) görsel URL', 'red',
  () => updateDoc(doc(ayse(), 'wallPosts', 'p1'), { comments: arrayUnion(yorum('ayse', { photoURL: 'http://iz.example/p.gif' })) }));
await t('yorumla birlikte gönderi metnini değiştirme', 'red',
  () => updateDoc(doc(ayse(), 'wallPosts', 'p1'), { comments: arrayUnion(yorum('ayse')), text: 'değişti' }));
await t('yorum ve beğeniyi aynı anda', 'red',
  () => updateDoc(doc(ayse(), 'wallPosts', 'p1'), { comments: arrayUnion(yorum('ayse')), likes: increment(1) }));
await t('başkasının gönderi metnini değiştirme', 'red',
  () => updateDoc(doc(ayse(), 'wallPosts', 'p1'), { text: 'ele geçirildi' }));
await t('yorum yerine dize (tip hilesi)', 'red',
  () => updateDoc(doc(ayse(), 'wallPosts', 'p1'), { comments: arrayUnion('düz metin') }));

// ── Dilek galaksisi (önceki düzeltmenin gerileme kontrolü) ──
await t('misafir dilekleri okuyabilir', 'izin',
  () => getDocs(query(collection(misafir(), 'constellationWishes'), orderBy('createdAt', 'desc'), limit(40))));
await t('misafir dilek bırakabilir', 'izin',
  () => setDoc(doc(misafir(), 'constellationWishes', 'w1'), { text: 'Dileğim', authorUid: 'anon', lightCount: 1, createdAt: new Date() }));

// ══════════════════════════════════════════════════════════════
// ORTAK TAROT (coop_sessions) — önceki sürümde emülatörde doğrulanan
// açıklar: hile önleme atlatma, kart adında XSS, davetle katılamama.
// ══════════════════════════════════════════════════════════════
const KART = {
  imparator: { cardId: 4,  name: { tr: 'İmparator', en: 'The Emperor', ru: 'Император' }, element: 'FIRE',  isReversed: false },
  ay:        { cardId: 18, name: { tr: 'Ay', en: 'The Moon', ru: 'Луна' },                element: 'WATER', isReversed: true  }
};
const yakin = () => Timestamp.fromMillis(Date.now() + 3600e3);
const kisi = uid => env.authenticatedContext(uid).firestore();
const oturumYol = (d, ...p) => doc(d, 'coop_sessions', 's1', ...p);
const sentez = (skor = 80) => ({ compositeResonanceScore: skor, elementalAlchemy: 'Ateş + Su', relationalTheme: 'Tema', actionableInsight: 'Öneri', calculatedAt: Timestamp.now() });

// durum: 'bos' | 'aCekti' | 'ikisiCekti'
async function oturumKur(alici, durum) {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async c => {
    const d = c.firestore();
    const aCekti = durum !== 'bos', ikisi = durum === 'ikisiCekti';
    await setDoc(oturumYol(d), { initiatorUid: 'A', recipientUid: ikisi ? 'B' : alici,
      status: aCekti ? 'INITIATOR_DRAWN' : 'PENDING_RECIPIENT', initiatorHasDrawn: aCekti, recipientHasDrawn: ikisi,
      createdAt: new Date(), expiresAt: yakin() });
    if (aCekti) await setDoc(oturumYol(d, 'draws', 'A'), { uid: 'A', card: KART.imparator, drawnAt: new Date() });
    if (ikisi)  await setDoc(oturumYol(d, 'draws', 'B'), { uid: 'B', card: KART.ay, drawnAt: new Date() });
  });
}
async function tc(ad, beklenen, kurulum, fn) {
  await oturumKur(...kurulum);
  try {
    await (beklenen === 'izin' ? assertSucceeds(fn()) : assertFails(fn()));
    sonuc.push(['✓', beklenen.padEnd(5), '[ortak] ' + ad]);
  } catch (e) {
    sonuc.push(['✗', beklenen.padEnd(5), '[ortak] ' + ad + '  ← BEKLENMEYEN: ' + String(e.message || e).slice(0, 90)]);
  }
}
const disaridanYaz = (uid, kart) => env.withSecurityRulesDisabled(c =>
  setDoc(oturumYol(c.firestore(), 'draws', uid), { uid, card: kart, drawnAt: new Date() }));

// ── Meşru akış: davet bağlantısı ──
await tc('A davetli oturum açar', 'izin', ['pending_invite', 'bos'],
  () => setDoc(doc(kisi('A'), 'coop_sessions', 'yeni'), { initiatorUid: 'A', recipientUid: 'pending_invite', status: 'PENDING_RECIPIENT',
    initiatorHasDrawn: false, recipientHasDrawn: false, createdAt: serverTimestamp(), expiresAt: yakin() }));
await tc('A kendi kartını yazar', 'izin', ['pending_invite', 'bos'],
  () => setDoc(oturumYol(kisi('A'), 'draws', 'A'), { uid: 'A', card: KART.imparator, drawnAt: serverTimestamp() }));
await tc('A "çektim" der (kartı yazılmışken)', 'izin', ['pending_invite', 'bos'], async () => {
  await disaridanYaz('A', KART.imparator);
  await updateDoc(oturumYol(kisi('A')), { initiatorHasDrawn: true, status: 'INITIATOR_DRAWN' });
});
await tc('B davetli oturumu okuyabilir', 'izin', ['pending_invite', 'aCekti'],
  () => getDoc(oturumYol(kisi('B'))));
await tc('B kendi kartını yazar', 'izin', ['pending_invite', 'aCekti'],
  () => setDoc(oturumYol(kisi('B'), 'draws', 'B'), { uid: 'B', card: KART.ay, drawnAt: serverTimestamp() }));
await tc('B katılır ve "çektim" der (kartı yazılmışken)', 'izin', ['pending_invite', 'aCekti'], async () => {
  await disaridanYaz('B', KART.ay);
  await updateDoc(oturumYol(kisi('B')), { recipientUid: 'B', recipientHasDrawn: true });
});
await tc("ikisi de çektikten sonra B, A'nın kartını okur", 'izin', ['B', 'ikisiCekti'],
  () => getDoc(oturumYol(kisi('B'), 'draws', 'A')));
await tc('B sonucu gerçek kartlarla yazar', 'izin', ['B', 'ikisiCekti'],
  () => updateDoc(oturumYol(kisi('B')), { revealedCards: { initiatorCard: KART.imparator, recipientCard: KART.ay }, synthesisPayload: sentez(), status: 'RESOLVED' }));
await tc('adı belli alıcı (B) kartını yazar ve "çektim" der', 'izin', ['B', 'aCekti'], async () => {
  await setDoc(oturumYol(kisi('B'), 'draws', 'B'), { uid: 'B', card: KART.ay, drawnAt: serverTimestamp() });
  await updateDoc(oturumYol(kisi('B')), { recipientUid: 'B', recipientHasDrawn: true });
});

// ── Saldırılar ──
await tc('HİLE: B kart yazmadan "çektim" der', 'red', ['B', 'aCekti'],
  () => updateDoc(oturumYol(kisi('B')), { recipientHasDrawn: true }));
await tc("HİLE: B çekmeden A'nın kartını okur", 'red', ['B', 'aCekti'],
  () => getDoc(oturumYol(kisi('B'), 'draws', 'A')));
await tc("SIZINTI: oturum dışı C, A'nın kartını okur", 'red', ['B', 'ikisiCekti'],
  () => getDoc(oturumYol(kisi('C'), 'draws', 'A')));
await tc('XSS: kart adında <img onerror>', 'red', ['B', 'aCekti'],
  () => setDoc(oturumYol(kisi('B'), 'draws', 'B'), { uid: 'B', card: Object.assign({}, KART.ay, { name: { tr: '<img src=x onerror=alert(1)>' } }), drawnAt: serverTimestamp() }));
await tc('YANLIŞ ELEMENT: İmparator Su olarak', 'red', ['B', 'aCekti'],
  () => setDoc(oturumYol(kisi('B'), 'draws', 'B'), { uid: 'B', card: Object.assign({}, KART.imparator, { element: 'WATER' }), drawnAt: serverTimestamp() }));
await tc('kartta fazladan alan', 'red', ['B', 'aCekti'],
  () => setDoc(oturumYol(kisi('B'), 'draws', 'B'), { uid: 'B', card: Object.assign({}, KART.ay, { power: 999 }), drawnAt: serverTimestamp() }));
await tc('kart aralık dışı (cardId 22)', 'red', ['B', 'aCekti'],
  () => setDoc(oturumYol(kisi('B'), 'draws', 'B'), { uid: 'B', card: Object.assign({}, KART.ay, { cardId: 22 }), drawnAt: serverTimestamp() }));
await tc('SAHTE SONUÇ: gösterilen kart çekilen değil', 'red', ['B', 'ikisiCekti'],
  () => updateDoc(oturumYol(kisi('B')), { revealedCards: { initiatorCard: KART.ay, recipientCard: KART.ay }, synthesisPayload: sentez(), status: 'RESOLVED' }));
await tc('XSS: revealedCards içine HTML', 'red', ['B', 'ikisiCekti'],
  () => updateDoc(oturumYol(kisi('B')), { revealedCards: { initiatorCard: { name: { tr: '<script>' } }, recipientCard: KART.ay }, synthesisPayload: sentez(), status: 'RESOLVED' }));
await tc('skor aralık dışı (100)', 'red', ['B', 'ikisiCekti'],
  () => updateDoc(oturumYol(kisi('B')), { revealedCards: { initiatorCard: KART.imparator, recipientCard: KART.ay }, synthesisPayload: sentez(100), status: 'RESOLVED' }));
await tc('iki kart çekilmeden sonuç', 'red', ['B', 'aCekti'],
  () => updateDoc(oturumYol(kisi('B')), { revealedCards: { initiatorCard: KART.imparator, recipientCard: KART.ay }, synthesisPayload: sentez(), status: 'RESOLVED' }));
await tc('kartı sonradan değiştirmek', 'red', ['B', 'ikisiCekti'],
  () => setDoc(oturumYol(kisi('B'), 'draws', 'B'), { uid: 'B', card: KART.imparator, drawnAt: serverTimestamp() }));
await tc('A kendi oturumuna alıcı olarak katılır', 'red', ['pending_invite', 'aCekti'],
  () => updateDoc(oturumYol(kisi('A')), { recipientUid: 'A', recipientHasDrawn: true }));
await tc('C, alıcısı B olan oturuma sızar', 'red', ['B', 'aCekti'], async () => {
  await disaridanYaz('C', KART.ay);
  await updateDoc(oturumYol(kisi('C')), { recipientUid: 'C', recipientHasDrawn: true });
});
await tc('C, alıcısı B olan oturuma kart yazar', 'red', ['B', 'aCekti'],
  () => setDoc(oturumYol(kisi('C'), 'draws', 'C'), { uid: 'C', card: KART.ay, drawnAt: serverTimestamp() }));
await tc('B oturumun sahibini (initiatorUid) değiştirir', 'red', ['B', 'aCekti'],
  () => updateDoc(oturumYol(kisi('B')), { initiatorUid: 'B' }));
await tc('anonim kullanıcı oturum açar', 'red', ['pending_invite', 'bos'], () => {
  const anon = env.authenticatedContext('Z', { firebase: { sign_in_provider: 'anonymous' } }).firestore();
  return setDoc(doc(anon, 'coop_sessions', 'anon'), { initiatorUid: 'Z', recipientUid: 'pending_invite', status: 'PENDING_RECIPIENT',
    initiatorHasDrawn: false, recipientHasDrawn: false, createdAt: serverTimestamp(), expiresAt: yakin() });
});

await env.cleanup();
for (const [d, b, a] of sonuc) console.log(`  ${d} ${b} ${a}`);
const hata = sonuc.filter(r => r[0] === '✗').length;
console.log(`\n  ${sonuc.length - hata}/${sonuc.length} senaryo beklendiği gibi`);
process.exit(hata ? 1 : 0);
