import type { VisualQcInput, VisualQcReport } from '@jingzhun/types'

function describeAsset(input: VisualQcInput) {
  const { asset, coverAsset } = input
  return [
    `素材类型：${asset.type}`,
    `素材名称：${asset.name}`,
    `素材地址：${asset.url}`,
    `文件大小：${asset.size} 字节`,
    asset.width && asset.height ? `尺寸：${asset.width}x${asset.height}` : null,
    asset.duration ? `时长：${asset.duration.toFixed(1)} 秒` : null,
    coverAsset ? `封面地址：${coverAsset.url}` : null,
  ]
    .filter(Boolean)
    .join('\n')
}

export function buildVisionDescribePrompt(input: VisualQcInput) {
  const assetHint = input.asset.type === 'video' ? '短视频素材' : '电商主图'
  return `
请你像电商视觉总监一样阅读这份${assetHint}，重点只看画面本身，不要复述任务要求。

请用中文输出简洁观察，覆盖以下 6 点：
1. 画面主体与商品是否足够突出
2. 首屏 / 第一眼焦点是否明确
3. 画面中的文字、字幕、贴片是否拥挤
4. 当前最强卖点是否真的被看见
5. 版式、配色、氛围是否贴合 ${input.platform} 平台
6. 最影响转化的 3 个问题和对应证据

如果画面里没有某项信息，直接说明“未观察到”，不要编造。
`.trim()
}

export function buildParseVisionPrompt(assetType: 'image' | 'video') {
  const assetHint = assetType === 'video' ? '商品短视频' : '商品主图'
  return `
请你先像电商运营一样阅读这份${assetHint}，只描述你真的能从画面里观察到的信息，不要脑补商品参数。

请用中文输出简洁观察，覆盖这些点：
1. 商品主体是什么，是否能看出品牌、品类、型号
2. 画面上直接写出的卖点、价格、规格、赠品或活动信息
3. 外观、结构、颜色、包装、使用场景、目标人群线索
4. 如果有不确定信息，明确写“无法确认”

不要输出 JSON，直接输出自然语言观察。
`.trim()
}

export function buildAnalyzePrompt(input: VisualQcInput, visualObservation?: string) {
  return `
你是一名电商商品视觉总监，需要判断当前素材是否适合在目标平台投放，并给出可执行的改稿策略。

请只输出 JSON，不要输出解释性文字，格式必须满足：
{
  "overallScore": 0-100,
  "decision": "pass" | "optimize" | "rebuild",
  "summary": "一句中文总结，必须具体，不要使用空泛套话",
  "visualObservation": "直接描述这张图/这支视频第一眼看到什么、主体是否突出、文字是否拥挤、氛围是否贴平台",
  "strongestAssetSignal": "这份素材里最值得保留的一个视觉信号",
  "topFindings": [
    {
      "title": "最关键的问题标题",
      "severity": "low" | "medium" | "high",
      "evidence": ["必须是画面里看得到的证据1", "必须是画面里看得到的证据2"],
      "whyItMatters": "为什么这会影响点击或转化",
      "action": "下一步怎么改"
    }
  ],
  "quickWins": ["可以立刻执行的小改动1", "可以立刻执行的小改动2"],
  "remakeStrategy": {
    "headlineDirection": "标题与卖点方向",
    "firstScreenPlan": ["建议1", "建议2", "建议3"],
    "subtitlePlan": ["建议1", "建议2"],
    "platformTone": "平台调性总结",
    "shotPlan": ["镜头建议1", "镜头建议2"],
    "copyFocus": ["改稿时优先保留的表达重点1", "改稿时优先保留的表达重点2"]
  }
}

输出要求：
1. 不要套用固定四类问题，不要机械复述“卖点不清晰/首屏无重点”这种空话。
2. topFindings 只保留 2-3 条最关键发现，每条都必须来自真实画面证据。
3. 优先指出具体问题，例如“价格贴片压住主体”“包装字很多但真正口味点没被放大”“主体太小导致第一眼先看到背景”。
4. visualObservation 要像人真的看完图后的短评，不要写成表格总结。
5. 如果素材有明显优点，写进 strongestAssetSignal，后续步骤 3 会延续这个优点继续改稿。

如果素材是主图，shotPlan 可以为空数组。
如果素材是短视频，要优先强调首屏节奏、字幕压缩与镜头切换建议。

商品标题：${input.title}
商品类目：${input.category}
核心卖点：${input.highlights.join('、')}
目标客群：${input.audience || '未提供'}
价格带：${input.priceBand || '未提供'}
目标平台：${input.platform}
补充备注：${input.notes || '无'}

素材信息：
${describeAsset(input)}

视觉模型观察：
${visualObservation || '未拿到视觉观察，请仅基于商品信息保守判断，并明确减少臆测。'}
`.trim()
}

export function buildParseDraftPrompt(args: {
  assetType: 'image' | 'video'
  assetName: string
  visualObservation?: string
  platformHint?: string
}) {
  return `
你是一名电商商品运营，需要根据素材画面先生成一版“上传页草稿”，帮助用户减少手动填写。

请只输出 JSON，不要输出解释性文字，格式必须满足：
{
  "title": "商品标题，尽量简洁准确；品牌或型号看不清时不要编造",
  "category": "二级类目风格，如 数码配件 / 蓝牙耳机",
  "highlights": ["卖点1", "卖点2", "卖点3"],
  "audience": "用 / 分隔的目标人群，无法确认时给宽泛但合理的人群",
  "priceBand": "价格带；如果无法从画面合理判断，输出空字符串",
  "notes": "给运营的补充备注，说明建议保留或继续确认什么",
  "visualObservation": "一句话描述你第一眼看到了什么"
}

生成要求：
1. 必须基于可见画面、包装文字、产品结构和常识进行保守归纳，不要编造功能参数。
2. title、category 必须可直接用于表单初稿，不要写成长句。
3. highlights 输出 3-5 条，优先保留画面中明确出现的卖点；看不清时可写可见特征或场景价值。
4. audience 可以适度概括，但不要写得过细。
5. priceBand 只有在画面、品牌定位或品类价格区间非常明确时才填写，否则留空。
6. 如果品牌、型号、容量、规格无法确认，notes 里要提醒人工核对。

素材类型：${args.assetType}
素材文件名：${args.assetName}
平台提示：${args.platformHint || '未提供'}

视觉观察：
${args.visualObservation || '未拿到视觉观察，请仅基于文件名和保守常识生成最小可用草稿。'}
`.trim()
}

export function buildRemakePrompt(input: VisualQcInput, report: VisualQcReport) {
  return `
你是一名电商创意导演，请根据质检报告直接产出可执行的改稿内容。

请只输出 JSON，不要输出解释性文字，格式必须满足：
{
  "script": "完整中文改稿脚本",
  "subtitleDraft": ["字幕1", "字幕2", "字幕3"],
  "storyboard": [
    {
      "scene": "场景名称",
      "duration": "0-2秒",
      "visual": "画面描述",
      "subtitle": "对应字幕"
    }
  ],
  "imagePrompt": "适合图像重制的中文提示词",
  "headline": "适合主图或首屏的大标题",
  "supportingBullets": ["短卖点1", "短卖点2", "短卖点3"]
}

要求：
1. 必须围绕商品真实卖点进行重制，不要脱离商品本身。
2. 主图重制要强调首屏聚焦、卖点分层、信息留白。
3. 视频改稿要强调前 3 秒吸引力、字幕减量、节奏更快。
4. 输出适合抖音/小红书/淘宝等平台的一版通用高转化稿。

商品标题：${input.title}
商品类目：${input.category}
核心卖点：${input.highlights.join('、')}
目标平台：${input.platform}
质检总结：${report.summary}
视觉观察：${report.visualObservation}
保留优点：${report.strongestAssetSignal}
关键发现：${report.topFindings.map((item) => `${item.title}｜证据：${item.evidence.join(' / ')}｜原因：${item.whyItMatters}｜动作：${item.action}`).join('；')}
快速修正：${report.quickWins.join('；')}
改稿方向：${report.remakeStrategy.headlineDirection}
首屏策略：${report.remakeStrategy.firstScreenPlan.join('；')}
字幕策略：${report.remakeStrategy.subtitlePlan.join('；')}
平台调性：${report.remakeStrategy.platformTone}
表达重点：${report.remakeStrategy.copyFocus.join('；')}
`.trim()
}
