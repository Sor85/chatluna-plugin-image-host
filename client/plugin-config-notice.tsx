import { SettingsIcon } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Button, Item, ItemActions, ItemContent, ItemDescription } from '@chatluna/ui-kit'
import { useT } from './i18n'

/**
 * v2 插件页「设置」标签里的提示：插件没有宿主配置项，设置全在图床页的「设置」标签编辑。
 * 宿主的 SchemaForm 对没有可见字段的对象整块不渲染（连同 description），所以提示经 `plugin.config` 槽位单独挂上。
 */
export function PluginConfigNotice() {
    const t = useT()
    const navigate = useNavigate()
    return (
        <Item variant="outline" size="sm" className="text-sm leading-5">
            <ItemContent>
                <ItemDescription>{t('image-host.pluginConfig.description')}</ItemDescription>
            </ItemContent>
            <ItemActions>
                <Button size="sm" variant="outline" onClick={() => navigate('/image-host?tab=settings')}>
                    <SettingsIcon />
                    {t('image-host.pluginConfig.open')}
                </Button>
            </ItemActions>
        </Item>
    )
}
