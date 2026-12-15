(() => {
  'use strict';
  const bridge = window.webkit?.messageHandlers?.bb2Native;
  if (!bridge) return;
  const errors = {fr:"Impossible d’exporter le fichier.",en:"Unable to export file.",it:"Impossibile esportare il file.",es:"No se pudo exportar el archivo.",ja:"ファイルをエクスポートできませんでした。"};
  document.addEventListener('click', async event => {
    const link = event.target.closest?.('a[download]');
    if (!link) return;
    const url = link.href;
    if (!/^(blob:|data:|bb2:\/\/localhost\/)/.test(url)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    try {
      const response = await fetch(url);
      if (!response.ok) throw Error('read');
      const blob = await response.blob();
      if (blob.size > 16777216) throw Error('size');
      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      bridge.postMessage({type:'export',name:link.download || 'bb2-download',data});
    } catch { alert(errors[document.documentElement.lang.slice(0,2)] || errors.en); }
  }, true);
})();
