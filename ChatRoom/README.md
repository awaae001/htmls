# ChatRoom.js

在网页里渲染聊天记录，不需要其他依赖。

```html
<link rel="stylesheet" href="main.css">
<script src="main.js"></script>

<div id="chat"></div>
<script>
  chatroom.init({
    chatroomName: 'chat',
    jsonFilePath: 'chatroom.json',
    title: '周末计划',
    float: 'left'
  });
</script>
```

## 配置

| 名称 | 说明 |
| --- | --- |
| `chatroomName` | 容器的 id，必填 |
| `jsonFilePath` | 聊天记录 JSON 的地址 |
| `messages` | 直接传消息数组，写了就不请求 `jsonFilePath` |
| `title` | 标题，默认“群聊的聊天记录” |
| `MyAvatar` | 自己的头像，图片链接或 QQ 号 |
| `hideAvatar` | 设为 `true` 隐藏所有头像 |
| `float` | `left` 或 `right`，靠边显示，后面的正文在旁边绕排 |

## 消息

```json
[
  { "name": "sys", "content": "周五 21:30" },
  { "name": "小明", "avatar": 123456, "content": "周末去爬山吗？" },
  { "name": "me", "content": "去！" },
  { "name": "小明", "chat": { "title": "登山群", "messages": [{ "name": "领队", "content": "八点集合" }] } }
]
```

`me` 是自己，`sys` 是系统消息。`avatar` 填图片链接或 QQ 号，同一个人写一次就行，不填显示名字首字。

`content` 是纯文本，可以用 `\n` 或 `<br>` 换行，还支持：

- `[:image::图片链接::]`
- `[:a::链接::文字::]`，文字可以省略
- `[:call::@某人::]`
- `[:rep:[某人]:原话::]`
- `[:chat:(标题)::JSON 地址::]`，展开时才加载

## 配色

默认是苍山绿。想换颜色，把 `main.css` 换成 `color/` 里的文件，或者自己覆盖 `--chat-accent`。
