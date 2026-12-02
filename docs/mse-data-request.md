# Request to MSE for automated data access (draft)

**Why this is needed:** the trading data on `open.mse.mn/securities/997` is loaded from
`/securities/997/tab/tradeinfo`, which sits behind MSE's anti-automation layer (`/assets/js/botblock.js`).
That script deliberately redirects automated browsers to `/error?reason=automated-access` and gates data
behind a session token. We do not work around it; we ask MSE for a sanctioned route instead.

Fill in the bracketed fields, then send to MSE (market data / IT department).

---

## Монгол хэлээр

**Хэнд:** Монголын хөрөнгийн бирж ХК, Мэдээллийн технологи / Зах зээлийн мэдээллийн хэлтэс
**Хэнээс:** [Байгууллагын нэр], [Овог нэр, албан тушаал]
**Огноо:** [YYYY-MM-DD]

**Сэдэв: MFG (Мандал Ирээдүйн Өсөлт) сангийн арилжааны мэдээллийг автоматаар авах хүсэлт**

Эрхэм хүндэт хамт олонд,

Бид МХБ-д бүртгэлтэй "Мандал Ирээдүйн Өсөлт" хөрөнгө оруулалтын сангийн (тэмдэглэгээ MFG,
ISIN MN00MFG40026) хөрөнгө оруулагчдад зориулсан мэдээллийн вэб хуудсыг хөгжүүлж байна.
Уг хуудсанд сангийн арилжааны мэдээллийг өдөр бүр, эх сурвалжийг нь "Монголын хөрөнгийн бирж
(open.mse.mn)" гэж тодорхой заан нийтлэх зорилготой.

open.mse.mn сайт автомат хандалтыг хязгаарладаг тул дараах мэдээллийг албан ёсны замаар авах
боломжийн талаар хүсэлт гаргаж байна:

1. Өдрийн арилжааны түүх: огноо, нээлтийн ханш, хаалтын ханш, өдрийн доод/дээд ханш,
   арилжигдсан ширхэг, арилжааны үнийн дүн, хэлцлийн тоо;
2. Нэгж эрхийн цэвэр хөрөнгийн үнэ цэнэ (NAV) болон огноо;
3. Багцын арилжааны түүх.

Дараах хувилбаруудын аль нэг нь бидэнд тохиромжтой:

- **API эсвэл өгөгдлийн файл** (JSON/CSV), хандалтын түлхүүртэй;
- **Зөвшөөрөлтэй автомат хандалт:** ажлын өдөр бүр 18:00 цагт (Улаанбаатар) нэг удаа,
  тодорхой User-Agent болон IP хаягаас `/securities/997/tab/tradeinfo` хуудсыг уншихыг зөвшөөрөх;
- МХБ-ийн **зах зээлийн мэдээллийн үйлчилгээ** (төлбөртэй бол үнэ, нөхцөлийг мэдэгдэнэ үү).

Хүсэлтийн давтамж өдөрт нэг удаа тул сайтын ачаалалд нөлөөлөхгүй. Ашиглалтын нөхцөл, эх
сурвалжийг заах шаардлагыг бүрэн дагаж мөрдөнө.

Холбоо барих: [Нэр], [утас], [и-мэйл]

Хүндэтгэсэн,
[Нэр, гарын үсэг]

---

## English

**To:** Mongolian Stock Exchange JSC, IT / Market Data
**From:** [Organisation], [Name, title]
**Date:** [YYYY-MM-DD]

**Subject: Automated access to trading data for MFG (Mandal Future Growth fund)**

Dear MSE team,

We are building an investor-information website for the Mandal Future Growth investment fund
(MFG, ISIN MN00MFG40026), listed on the MSE. The site will publish the fund's daily trading data,
clearly attributed to "Mongolian Stock Exchange (open.mse.mn)".

Because open.mse.mn restricts automated access, we would like to obtain the following through
a sanctioned channel:

1. Daily trade history: date, open, close, day low/high, volume, traded value, number of deals;
2. Net asset value (NAV) per unit with its date;
3. Block-trade history.

Any of these would work for us:

- an **API or data file** (JSON/CSV) with an access key;
- **permission for automated access**: one request per trading day at 18:00 Ulaanbaatar time
  to `/securities/997/tab/tradeinfo`, from an identified User-Agent and IP address;
- MSE's **market-data service** (if paid, please share pricing and terms).

The request rate is once per day, so the load is negligible. We will follow MSE's terms of use
and attribution requirements.

Contact: [Name], [phone], [email]

Kind regards,
[Name]
