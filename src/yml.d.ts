// src/webui.ts 增强 @chatluna/ui-client/client 时会编译其入口，入口导入 locales/*.yml；主构建、测试与客户端共用这份声明
declare module '*.yml' {
    const messages: Record<string, string>
    export default messages
}
