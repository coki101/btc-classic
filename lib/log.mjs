const LEVELS={debug:10,info:20,warn:30,error:40};
export const LOG_LEVEL=LEVELS[process.env.LOG_LEVEL]||LEVELS.info;
export function log(level,message,fields={}){
 if((LEVELS[level]||20)<LOG_LEVEL)return;
 const line={ts:new Date().toISOString(),level,msg:message,...fields};
 (level==='error'?console.error:level==='warn'?console.warn:console.log)(JSON.stringify(line));
}
export const logger={
 debug:(m,f)=>log('debug',m,f),
 info:(m,f)=>log('info',m,f),
 warn:(m,f)=>log('warn',m,f),
 error:(m,f)=>log('error',m,f),
};
