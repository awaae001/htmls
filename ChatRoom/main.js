/**
 * ChatRoom.js —— 在网页里渲染聊天记录，无依赖。用法见 README.md
 */
(() => {
  /** 创建元素；字符串子节点一律是纯文本，不会当成 HTML 执行 */
  const el = (tag, className, children = [], attributes = {}) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
    node.append(...children);
    return node;
  };

  const loadMessages = async (url) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url} 返回 ${response.status}`);
    return response.json();
  };

  const avatarUrl = (avatar) => {
    const value = String(avatar ?? '').trim();
    if (/^(https?:\/)?\//.test(value)) return value;
    return /^\d+$/.test(value) ? `https://q1.qlogo.cn/g?b=qq&nk=${value}&s=100` : undefined;
  };

  /** 首字垫在图片下面，图片加载失败时移除图片，露出首字 */
  const renderAvatar = (name, url) => {
    const chars = Array.from(name);
    const hue = chars.reduce((sum, char) => (sum * 31 + char.codePointAt(0)) % 360, 7);
    const avatar = el('span', 'chat-avatar', [chars[0].toUpperCase()], { 'aria-hidden': 'true' });
    avatar.style.setProperty('--chat-hue', hue);
    if (url) {
      const image = el('img', 'no-lightbox', [], { alt: '', loading: 'lazy' });
      image.addEventListener('error', () => image.remove(), { once: true });
      image.src = url;
      avatar.append(image);
    }
    return avatar;
  };

  /** 转发的聊天记录：原地展开；source 是消息数组，或者第一次展开时才请求的 JSON 地址 */
  const renderForward = (title, source, options) => {
    const isInline = Array.isArray(source);
    const body = el('div', 'chat-forward-body', isInline ? renderMessages(source, options) : []);
    const meta = isInline ? `转发的聊天记录 · ${source.length} 条` : '转发的聊天记录';
    const details = el('details', 'chat-bubble chat-forward', [
      el('summary', '', [
        el('span', 'chat-forward-title', [title]),
        el('span', 'chat-forward-meta', [meta])
      ]),
      body
    ]);

    if (!isInline) {
      let requested = false;
      details.addEventListener('toggle', async () => {
        if (!details.open || requested) return;
        requested = true;
        body.replaceChildren('加载中…');
        try {
          body.replaceChildren(...renderMessages(await loadMessages(source), options));
        } catch (error) {
          requested = false; // 收起再展开可以重试
          console.error('[chatroom]', error);
          body.replaceChildren('聊天记录加载失败');
        }
      });
    }
    return details;
  };

  const contentPattern =
    /\[:image::(https?:\/\/\S+?)::\]|\[:a::(https?:\/\/\S+?)(?:::([^\]]+?))?::\]|\[:call::(@[^:]+?)::\]|\[:rep:\[([^\]]+)\]:(.*?)::\]|\[:chat:\(([^)]+)\)::(\S+?)::\]|<br\s*\/?>|\n/g;

  const renderContent = (content, options) => {
    const output = [];
    let cursor = 0;
    for (const match of content.matchAll(contentPattern)) {
      if (match.index > cursor) output.push(content.slice(cursor, match.index));
      cursor = match.index + match[0].length;

      const [, image, href, label, call, user, quote, chatTitle, chatUrl] = match;
      if (image) {
        output.push(el('img', 'chat-image', [], { src: image, alt: '聊天图片', loading: 'lazy' }));
      } else if (href) {
        output.push(el('a', '', [label ?? href], { href, target: '_blank', rel: 'noopener noreferrer' }));
      } else if (call) {
        output.push(el('span', 'chat-mention', [call]));
      } else if (user) {
        output.push(el('span', 'chat-quote', [el('span', 'chat-quote-name', [user]), quote]));
      } else if (chatUrl) {
        output.push(renderForward(chatTitle, chatUrl, options));
      } else {
        output.push(el('br'));
      }
    }
    if (cursor < content.length) output.push(content.slice(cursor));
    return output;
  };

  const renderBubble = (message, options) => {
    if (message.chat) {
      return renderForward(message.chat.title ?? '聊天记录', message.chat.messages, options);
    }
    const content = renderContent(String(message.content ?? '').trim(), options);
    if (content.length === 1 && content[0].tagName === 'DETAILS') return content[0];
    const isImage = content.length === 1 && content[0].tagName === 'IMG';
    return el('div', isImage ? 'chat-bubble chat-bubble-media' : 'chat-bubble', content);
  };

  const nameOf = (message) => String(message.name ?? '').trim() || '未知';

  /** 同一个人连续发的消息合成一组，头像和名字只出现一次 */
  const renderMessages = (messages, options) => {
    if (!Array.isArray(messages)) throw new Error('聊天记录必须是消息数组');

    const avatars = new Map();
    for (const message of messages) {
      const key = nameOf(message).toLowerCase();
      const url = avatarUrl(message.avatar);
      if (url && !avatars.has(key)) avatars.set(key, url);
    }

    const output = [];
    let current;
    for (const message of messages) {
      const name = nameOf(message);
      const key = name.toLowerCase();
      if (key === 'sys') {
        current = undefined;
        output.push(el('div', 'chat-notice', renderContent(String(message.content ?? '').trim(), options)));
        continue;
      }

      if (current?.key !== key) {
        const isMe = key === 'me';
        const displayName = isMe ? '我' : name;
        const body = el('div', 'chat-group-body', [el('span', 'chat-name', [displayName])]);
        const group = el('div', isMe ? 'chat-group chat-group-me' : 'chat-group');
        if (!options.hideAvatar) {
          group.append(renderAvatar(displayName, isMe ? avatarUrl(options.MyAvatar) : avatars.get(key)));
        }
        group.append(body);
        output.push(group);
        current = { key, body };
      }
      current.body.append(renderBubble(message, options));
    }
    return output;
  };

  const renderRoom = (messages, options) => {
    const title = options.title || '群聊的聊天记录';
    const log = renderMessages(messages, options);
    const count = messages.filter((message) => nameOf(message).toLowerCase() !== 'sys').length;
    const side = ['left', 'right'].includes(options.float) ? ` chat-room-${options.float}` : '';
    return el('figure', `chat-room${side}`, [
      el('figcaption', '', [
        el('span', 'chat-title', [title]),
        el('span', 'chat-count', [`${count} 条消息`])
      ]),
      el('div', 'chat-log', log, { role: 'group', 'aria-label': title, tabindex: '0' })
    ]);
  };

  const init = async (options = {}) => {
    const container = document.getElementById(options.chatroomName);
    if (!container) {
      console.error(`[chatroom] 找不到 id 为 "${options.chatroomName}" 的容器`);
      return;
    }
    try {
      const messages = options.messages ?? (await loadMessages(options.jsonFilePath));
      container.replaceChildren(renderRoom(messages, options));
    } catch (error) {
      console.error('[chatroom]', error);
      container.textContent = '聊天记录加载失败';
    }
  };

  window.chatroom = { init };
})();
