// Local browser selection only. CI and remote suites keep their existing defaults.
export function localBrowserChannel(env,platform,exists){
  if(['msedge','chrome'].includes(env.PLAYWRIGHT_CHANNEL??''))return env.PLAYWRIGHT_CHANNEL;
  if(env.CI||platform!=='win32'||env.UNIMARKET_TEST_MODE!=='offline')return undefined;
  return ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Microsoft/Edge/Application/msedge.exe'].some(exists)?'msedge':undefined;
}
