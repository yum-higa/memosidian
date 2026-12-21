import { saveSelection } from './storage.js';

const MENU_ID = 'memosidian-append';

// 右クリックメニューは拡張機能のインストール/更新時に一度だけ登録する。
// Service Worker が停止・再起動しても登録内容は Chrome 側に残る
chrome.runtime.onInstalled.addListener(() => {
    chrome.contextMenus.create({
        id: MENU_ID,
        title: 'Memosidian に追記',
        // テキストを選択しているときだけ出す
        contexts: ['selection'],
    });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
    if (info.menuItemId !== MENU_ID) return;
    if (!info.selectionText) return;

    await saveSelection({
        text: info.selectionText,
        url: info.pageUrl ?? tab?.url ?? '',
        title: tab?.title ?? '',
        capturedAt: Date.now(),
    });

    try {
        // Chrome 127 以降はメニュークリックからポップアップを開ける
        await chrome.action.openPopup();
    } catch {
        // 使えない環境では独立した小窓で開く
        await chrome.windows.create({
            url: chrome.runtime.getURL('popup.html'),
            type: 'popup',
            width: 420,
            height: 640,
        });
    }
});
