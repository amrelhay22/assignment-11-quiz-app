# QuizMaster 🧠

Quiz app بالمشروع بتاع الكورس: فورم في الأول، بعدها Loading، بعدها أسئلة
True/False و Multiple Choice من Open Trivia DB، كل سؤال ليه 15 ثانية و Sound
Effects، والنتيجة بتتحفظ في Leaderboard.

اتعمل بـ **OOP** (كلاسات) و **Bootstrap 5** زي ما طلبت، والـ Look بتاع الديزاين
الأصلي (نيون / أركيد / خطوط Orbitron و Rajdhani) متحافظ عليه.

---

## 1) طريقة التشغيل

**دبل كليك على `index.html`** وخلاص. المشروع مكتوب بـ Scripts عادية (مش
`type="module"`)، فبيشتغل من غير سيرفر ومن غير Live Server.

الملفات بتحمّل بالترتيب في آخر `index.html`:

```html
<script src="./js/constants.js"></script>
<script src="./js/offline-questions.js"></script>
<script src="./js/sounds.js"></script>
<script src="./js/quiz.js"></script>
<script src="./js/question.js"></script>
<script src="./js/app.js"></script>
```

كل ملف بيعرّف كلاس أو متغيرات Global، و`app.js` آخر واحد عشان يلاقي كل حاجة
متعملة قبله. (ولو حبيت تشغله بـ Live Server برضه شغال عادي.)

## 2) الملفات

```
quiz-master/
├── index.html            ← الفورم + مكان الأسئلة
├── css/
│   └── theme.css         ← ستايل الديزاين الأصلي + شوية سطور للـ <select>
├── js/
│   ├── app.js            ← نقطة البداية (يتحمّل آخر واحد): الفورم والـ Loading
│   ├── quiz.js           ← كلاس Quiz  (الأسئلة، السكور، الـ Leaderboard)
│   ├── question.js       ← كلاس Question (عرض سؤال + التايمر + اختيار الإجابة)
│   ├── sounds.js         ← كلاس SoundManager (أصوات صح/غلط بـ Web Audio)
│   ├── constants.js      ← كل الأرقام الثابتة (15 ثانية، 1-50 سؤال، إلخ)
│   └── offline-questions.js ← أسئلة بديلة تُستخدم بس لو الـ API وقع
└── images/
    └── favicon.png
```

---

## 3) الـ OOP فين بالظبط؟

| كلاس | مسؤوليته |
| --- | --- |
| `Quiz` | بيمسك إعدادات اللعبة، بيجيب الأسئلة من الـ API، بيحسب السكور والنسبة، وبيحفظ الـ High Scores في `localStorage`. مبيعرفش حاجة عن الـ DOM. |
| `Question` | بيعرض سؤال واحد: البطاقة، شريط التقدّم، التايمر، أزرار الإجابات، كلاس `correct` / `wrong` / `correct-reveal`، وبعدين ينادي السؤال اللي بعده. |
| `SoundManager` | بيولّد صوت الصح (نغمة صاعدة) وصوت الغلط (باز نازل) من غير أي ملفات صوت. |

`app.js` هو الـ Controller: بيقرأ الفورم ويوصل الكلاسات بالـ DOM.

### الحاجات اللي طلبها البريف

- **الفورم:** نوع الأسئلة (Mixed / Multiple / True-False) + الصعوبة + عدد الأسئلة.
- **الـ Loading:** سبينر Bootstrap لحد ما الـ `fetch` يرجّع.
- **الاختيار بالكليك أو بالكيبورد:** دوس على الإجابة، أو اضغط `1` `2` `3` `4`.
- **السكور:** كل إجابة صح `+1` (شوف `Quiz.incrementScore`).
- **التايمر:** 15 ثانية لكل سؤال بـ `setInterval`، وبتبقى حمرا في آخر 5 ثواني،
  ولو خلص الوقت بيتعلّم الإجابة الصح ويتحرك للسؤال اللي بعده.
- **الأصوات:** `soundManager.playCorrect()` و `soundManager.playWrong()`.
- **النتيجة:** نسبة مئوية + Leaderboard (أفضل 10 نتايج في المتصفح).

---

## 4) الـ API

المصدر: **Open Trivia DB** — <https://opentdb.com/api_config.php>

`Quiz.buildApiUrl()` بيبني اللينك، مثال:

```
https://opentdb.com/api.php?amount=10&category=9&difficulty=easy&type=multiple
```

الـ API بيرجّع `response_code`:
`0` = تمام، `1` = مفيش أسئلة بالمواصفات دي، `5` = محاولات كتير في وقت قصير
(استنى شوية وجرب تاني). الكود بيتعامل مع التلاتة وبيعرض رسالة مفهومة.

> **ملحوظة:** opentdb ساعات بيقع أو بيرفض الطلبات لو الشبكة بتحجبه. في الحالة دي
> التطبيق بيشتغل بأسئلة جاهزة من `offline-questions.js` وبيظهر تنبيه أصفر فوق.
> ده Fallback بس — لو عايزه يختفي خالص، امسح السطر اللي بينادي
> `useOfflineQuestions()` في `quiz.js`.

---

## 5) لو عايز تعدّل حاجة

| عايز تغيّر | المكان |
| --- | --- |
| مدة السؤال (15 ثانية) | `js/constants.js` → `TIME_PER_QUESTION` |
| عدد الأسئلة المسموح | `js/constants.js` → `MIN_QUESTIONS` / `MAX_QUESTIONS` |
| الألوان والخطوط | `css/theme.css` → المتغيرات فوق في `:root` |
| الأصوات | `js/sounds.js` → الترددات في `playCorrect` / `playWrong` |
| عدد نتايج الـ Leaderboard | `js/constants.js` → `MAX_HIGH_SCORES` |

### نصايح للمناقشة مع المدرب

- الوراثة (Inheritance) لسه مش مستخدمة: تقدر تعمل `class TimedQuestion extends Question`
  أو `class MultipleChoiceQuestion extends Question` وتشرحها كـ Extension للـ OOP.
- الـ `SoundManager` مثال كويس على **Encapsulation**: كل تفاصيل الصوت جوه الكلاس،
  والبرا بينادي `playCorrect()` وخلاص.


---

## 6) الديزاين و Bootstrap

الستايل الأساسي هو نفس `style.css` اللي جوه الديزاين اللي اتبعت (نفس المتغيرات
والخطوط والحدود والأنيميشن)، ونقلته زي ما هو في `css/theme.css`.
Bootstrap 5 محمّل معاه، وبنستخدم منه الكلاسات (`form-control` / `form-select` /
`btn-play` / الـ Grid)، وفي آخر `theme.css` فيه قسم اسمه **Bootstrap bridge**
بيخلي الـ `<select>` العادي شكله بالظبط زي الـ Custom Dropdown بتاع الديزاين
(أيقونة شمال، سهم يمين، نفس الحدود والـ radius).

حقل **Question Type** مش موجود في الديزاين الأصلي، ضفته بعد Select Arena بنفس
شكل باقي الحقول عشان البريف بيطلب اختيار نوع الأسئلة.
