// Local file URLs cannot reliably import ES modules. Only the file launcher
// needs the prebuilt script. HTTP and GitHub Pages keep using the source modules.
const localFile = location.protocol === 'file:'
const entry = document.createElement('script')
if (!localFile) entry.type = 'module'
entry.src = localFile ? './js/offline.bundle.js' : './js/main.js'
entry.onerror = () => {
  document.querySelector('#viewport').textContent = localFile
    ? '找不到遊戲程式。請將 index.html 和 js、css、assets 資料夾放在一起，再重新開啟。'
    : '無法載入遊戲程式。請確認伺服器已啟動，並重新整理頁面。'
}
document.head.append(entry)
