const {onCall,HttpsError}=require('firebase-functions/v2/https');
const {initializeApp}=require('firebase-admin/app');
const {getFirestore,FieldValue,Timestamp}=require('firebase-admin/firestore');
const {getAuth}=require('firebase-admin/auth');
const crypto=require('node:crypto');
initializeApp();const db=getFirestore();
const cleanNick=s=>String(s||'').trim().normalize('NFKC');
const keyNick=s=>cleanNick(s).toLocaleLowerCase('pt-BR');
const alias=nick=>`${encodeURIComponent(keyNick(nick))}@login.system-omr.invalid`;
const randomCode=()=>`OMR-${crypto.randomInt(100000,1000000)}`;
exports.createHabboChallenge=onCall({region:'southamerica-east1',enforceAppCheck:false},async req=>{
 const nick=cleanNick(req.data?.nick);if(nick.length<2||nick.length>30)throw new HttpsError('invalid-argument','Nick inválido.');
 const id=keyNick(nick),userRef=db.doc(`usernames/${id}`),challengeRef=db.doc(`registrationChallenges/${id}`);
 if((await userRef.get()).exists)throw new HttpsError('already-exists','Este nick já possui cadastro.');
 const code=randomCode();await challengeRef.set({nick,codeHash:crypto.createHash('sha256').update(code).digest('hex'),createdAt:FieldValue.serverTimestamp(),expiresAt:Timestamp.fromMillis(Date.now()+15*60*1000),attempts:0});
 return {code,expiresInSeconds:900};
});
exports.verifyHabboAndRegister=onCall({region:'southamerica-east1',enforceAppCheck:false},async req=>{
 const nick=cleanNick(req.data?.nick),code=String(req.data?.code||''),password=String(req.data?.password||'');
 if(nick.length<2||nick.length>30||password.length<6||password.length>128)throw new HttpsError('invalid-argument','Dados de cadastro inválidos.');
 const id=keyNick(nick),challengeRef=db.doc(`registrationChallenges/${id}`),usernameRef=db.doc(`usernames/${id}`);
 const snap=await challengeRef.get();if(!snap.exists)throw new HttpsError('failed-precondition','Gere um novo código de missão.');
 const challenge=snap.data();if(challenge.expiresAt.toMillis()<Date.now())throw new HttpsError('deadline-exceeded','O código expirou. Gere outro.');
 const digest=crypto.createHash('sha256').update(code).digest('hex');if(digest!==challenge.codeHash)throw new HttpsError('permission-denied','Código incorreto.');
 if((await usernameRef.get()).exists)throw new HttpsError('already-exists','Este nick já possui cadastro.');
 let habbo;try{const response=await fetch(`https://www.habbo.com.br/api/public/users?name=${encodeURIComponent(nick)}`,{headers:{'accept':'application/json'},signal:AbortSignal.timeout(10000)});if(!response.ok)throw new Error('Habbo API indisponível');habbo=await response.json()}catch(e){throw new HttpsError('unavailable','Não foi possível consultar o Habbo agora. Tente novamente mais tarde.')}
 const motto=typeof habbo?.motto==='string'?habbo.motto:'';if(!motto.includes(code))throw new HttpsError('failed-precondition','O código ainda não aparece na missão desse personagem.');
 const email=alias(nick);let user;try{user=await getAuth().createUser({email,password,displayName:nick})}catch(e){if(e.code==='auth/email-already-exists')throw new HttpsError('already-exists','Este nick já possui conta.');throw new HttpsError('internal','Não foi possível criar a conta.')}
 try{const batch=db.batch();batch.set(usernameRef,{uid:user.uid,nick,createdAt:FieldValue.serverTimestamp()});batch.set(db.doc(`users/${user.uid}`),{uid:user.uid,displayName:nick,username:id,email,rank:'Recruta',role:'member',status:'active',createdAt:FieldValue.serverTimestamp()});batch.delete(challengeRef);await batch.commit();return {ok:true}}catch(e){await getAuth().deleteUser(user.uid);throw new HttpsError('internal','Falha ao salvar o perfil. Tente novamente.')}
});
