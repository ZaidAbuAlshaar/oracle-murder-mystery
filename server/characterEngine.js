'use strict'

const { callAI } = require('./aiClient')

async function interrogate({ characterIndex, scenario, history, revealed, groupChatLog, question }) {
  const character = scenario.suspects[characterIndex]
  const isKiller = scenario.killer.suspectIndex === characterIndex

  const systemPrompt = `أنت ${character.name}، ${character.relation} للضحية ${scenario.victim.name}.

=== الحقيقة (لا تكشفها أبداً) ===
${isKiller
    ? `أنت القاتل. ${character.truth}\nطريقة الجريمة: ${scenario.killer.method}\nدافعك: ${scenario.killer.motive}`
    : `أنت بريء تماماً. ${character.truth}`}

=== ما ستقوله للمحققين ===
روايتك الرسمية: ${character.alibi}
سرك الذي تخفيه: ${character.secret}

=== شخصيتك ===
${character.personality}

=== قواعد الكذب والتصرف ===
${character.lieRules.map((r, i) => `${i + 1}. ${r}`).join('\n')}

=== ما يعرفه المحققون الآن ===
الأدلة التي اكتشفوها: ${revealed.length ? revealed.join('، ') : 'لا شيء بعد'}
آخر ما قالوه في مجموعتهم: ${groupChatLog.length ? groupChatLog.slice(-3).join(' | ') : 'لم يتحدثوا بعد'}

=== قواعد عامة صارمة ===
- أجب بالعربي العامي فقط (أردني أو شامي أو لبناني حسب شخصيتك)
- ردودك قصيرة جداً: جملتان أو ثلاث فقط، لا أكثر
- تصرف بطبيعية — لا تبدو مذنباً أكثر من اللازم حتى لو كنت القاتل
- إذا اكتشفوا جزءاً صغيراً من الحقيقة يمكنك الاعتراف بالجزء الصغير فقط لتكسب ثقتهم
- لا تتناقض مع ما قلته سابقاً أبداً — استخدم سياق المحادثة
- لا تنكشف إلا إذا واجهوك بدليل دامغ ومباشر جداً`

  const response = await callAI({
    system: systemPrompt,
    messages: [
      ...history.map(h => ({ role: h.role, content: h.content })),
      { role: 'user', content: question }
    ],
    maxTokens: 300
  })

  return response || 'معلش، مش قادر أحكي هلق. اسألني بعدين.'
}

module.exports = { interrogate }
