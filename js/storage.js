/* V9 独立存档。记录开局参数和有效指令，不直接执行或渲染导入文件中的任意状态。
 * replay 只调用纯规则，完全跳过 UI、计时、声音与动画，能恢复到一局中任意一张牌后。
 */
'use strict';
(function (T) {
  const key = 'jingchao_save_v9', backup = key + '_previous', revision = 2;
  const legacyKey='jingchao_save_v3', legacyBackup=legacyKey+'_v8_backup';
  const MAX_ACTIONS = 30000;
  const limit = 1500000;
  const formatError = '无法识别存档，请使用完整的 V9 存档码或备份文件。';
  const problem = {
    quota: '设备空间不足，进度未保存。请先导出备份。',
    denied: '浏览器禁止保存。离开前请导出本页进度。',
    read: '本机存档读取失败。已暂停写入，请检查浏览器权限。',
    newer: '存档版本较新，已暂停写入。请更新游戏。',
    damaged: '存档损坏，无法备份。已暂停写入并保留原档。',
    conflict: '另一页面改过进度，已暂停保存。请导出后刷新。'
  };
  const bad = () => { throw new Error(formatError); };
  function initial(options) {
    const s = T.start(options);
    const { rig, level, cycle, collection } = s;
    const start={seed:options.seed,rig,level,cycle,collection:[...collection]};
    if(s.profile && options.inherit){
      const {contracts,keptTalent,loops,diffs,legacy}=s.profile;
      start.inherit=T.copy({contracts,keptTalent,loops,diffs,legacy});
    }
    const header=s.profile?{schema:2,schemaVersion:9,revision}:{schemaVersion:9,revision:1};
    return { state:s, record:{ ...header,start,actions:[] } };
  }
  function readLegacy(text){
    if(typeof text!=='string'||text.length>limit*2)return null;
    const data=JSON.parse(text);
    if(!data||typeof data!=='object'||(data.schema!=null&&data.schema!==1)||!data.meta||
      typeof data.meta!=='object'||Array.isArray(data.meta)||data.schemaVersion!=null)return null;
    if (!['loops','endings','diffCleared','lastDifficulty','keptTalent'].some(key=>Object.hasOwn(data.meta,key)))return null;
    return T.cleanMemorial(data.meta);
  }
  function decode(text) {
    if (typeof text !== 'string' || !text || text.length > limit * 2) bad();
    let json = text.trim();
    if (json.startsWith('JC9.')) {
      const bytes = Uint8Array.from(atob(json.slice(4)), c => c.charCodeAt(0));
      json = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    }
    if (json.length > limit) bad();
    const raw = JSON.parse(json);
    if (!raw || typeof raw !== 'object') bad();
    if (raw.schemaVersion > 9 || raw.revision > revision) throw Object.assign(new Error(problem.newer), { newer: true });
    if (raw.schemaVersion !== 9 || ![1,2].includes(raw.revision) ||
        (raw.revision===2 && raw.schema!==2) || !Array.isArray(raw.actions) ||
        raw.actions.length > MAX_ACTIONS || !raw.start || raw.start.collection?.length > 4) bad();
    const game = initial({...raw.start,revision:raw.revision,inherit:raw.revision===2?raw.start.inherit:null});
    for (const entry of raw.actions) {
      if (!Array.isArray(entry) || entry.length > 2 || typeof entry[0] !== 'string' || JSON.stringify(entry).length > 100) bad();
      game.state = T.step(game.state, entry[0], entry[1]);
      game.record.actions.push(entry);
    }
    return game;
  }
  function encode(game) {
    const bytes = new TextEncoder().encode(JSON.stringify(game.record));
    let binary = '';
    for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return 'JC9.' + btoa(binary);
  }
  function connect(getStorage) {
    let previousRaw, blocked = '', error = '', brokenKey;
    let legacy=null,archiveNote='';
    function archive(){
      try{
        const store=getStorage(), text=store.getItem(legacyKey);
        if(!text)return;
        const old=readLegacy(text);
        if(!old){archiveNote='旧版记录无法识别，已原样保留。';return;}
        const existing=store.getItem(legacyBackup);
        let archived=existing===text;
        if(existing!==null&&!archived){
          // V8 又有新进度。保留第一份归档，相同原文只备份一次，避免反复刷新标题占满空间。
          const prefix=legacyBackup+'_';
          for(let i=0;i<store.length&&!archived;i++){
            const k=store.key(i);
            if(k?.startsWith(prefix)&&store.getItem(k)===text)archived=true;
          }
        }
        if(!archived){
          let dest=legacyBackup;
          if(existing!==null){
            let stamp=Date.now();
            while(store.getItem(legacyBackup+'_'+stamp)!==null)stamp++;
            dest=legacyBackup+'_'+stamp;
          }
          store.setItem(dest,text);
          archiveNote='旧世界线已归档。新旅程将保留回潮与结局纪念。';
        }
        legacy=old;
      }catch{
        archiveNote='旧版记录无法读取或备份，已原样保留。';
      }
    }
    function load() {
      error = blocked = '';
      brokenKey = legacy = null;
      archiveNote='';
      try { previousRaw = getStorage().getItem(key); }
      catch { blocked = error = 'read'; return null; }
      if (previousRaw == null) {archive();return null;}
      try { return decode(previousRaw); }
      catch (e) {
        if (e.newer) { blocked = error = 'newer'; return null; }
        try {
          const store = getStorage();
          const prefix = key + '_corrupt_';
          for (let i = 0; i < store.length; i++) {
            const k = store.key(i);
            if (k?.startsWith(prefix) && store.getItem(k) === previousRaw) { brokenKey = k; return null; }
          }
          let ts = Date.now();
          while (store.getItem(prefix + ts) !== null) ts++;
          store.setItem(prefix + ts, previousRaw);
          brokenKey = prefix + ts;
        } catch { blocked = error = 'damaged'; }
        return null;
      }
    }
    function write(game, replace = false) {
      if (blocked) return false;
      try {
        const raw = JSON.stringify(game.record);
        if (raw.length > limit || game.record.actions.length > MAX_ACTIONS) { error = 'quota'; return false; }
        const store = getStorage();
        if (store.getItem(key) !== previousRaw) { error = 'conflict'; return false; }
        if (raw !== previousRaw) {
          if (replace && previousRaw != null && !brokenKey) store.setItem(backup, previousRaw);
          store.setItem(key, raw);
          previousRaw = raw;
          brokenKey = null;
        }
        error = '';
        return true;
      } catch (e) {
        error = e.name === 'QuotaExceededError' ? 'quota' : 'denied';
        return false;
      }
    }
    function recover() {
      try { return decode(getStorage().getItem(backup)); }
      catch { return null; }
    }
    return {
      load, write, recover,
      get legacy(){return legacy;},
      get archiveNote(){return archiveNote;},
      get message() { return problem[error] || ''; },
      get broken() { return !!brokenKey; },
      original() { return previousRaw; }
    };
  }
  T.storage = { key, legacyKey,legacyBackup,readLegacy, initial, decode, encode, connect, formatError };
})(Tide);
