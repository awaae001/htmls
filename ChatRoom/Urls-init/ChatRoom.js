/**
 * 独立查看页：从网址参数读取 jsonFilePath、title、myAvatar，渲染到 #chatContainer。
 * 会自动加载上一级目录的 main.js，部署时请保持目录结构。
 */
(() => {
  const script = document.createElement('script');
  script.src = new URL('../main.js', document.currentScript.src).href;
  script.onload = () => {
    const params = new URLSearchParams(window.location.search);
    window.chatroom.init({
      chatroomName: 'chatContainer',
      jsonFilePath: params.get('jsonFilePath'),
      MyAvatar: params.get('myAvatar'),
      title: params.get('title')
    });
  };
  document.head.append(script);
})();
