// 5 topics x 20 words = 100 words.
// Row format: Korean | romanization | pos(n/v/a/d) | Korean gloss | English | Japanese | Chinese | Vietnamese | example sentence (fictional names only)
export const TOPICS = ['daily', 'school', 'work', 'travel', 'health'];

const RAW = {
  daily: `
물|mul|n|마시는 맑은 액체|water|水|水|nước|물을 자주 마셔요.
집|jip|n|사람이 사는 곳|home, house|家|家|nhà|우리 집은 서울에 있어요.
밥|bap|n|쌀로 지은 음식, 식사|cooked rice, meal|ご飯|饭|cơm|아침에 밥을 먹어요.
친구|chingu|n|가깝게 지내는 사람|friend|友達|朋友|bạn bè|민수는 제 친구예요.
가족|gajok|n|함께 사는 사람들|family|家族|家人|gia đình|가족과 같이 살아요.
시간|sigan|n|때의 길이, 여유|time|時間|时间|thời gian|지금은 시간이 없어요.
오늘|oneul|n|지금 지나가는 이 날|today|今日|今天|hôm nay|오늘은 날씨가 좋아요.
사다|sada|v|돈을 주고 물건을 얻다|to buy|買う|买|mua|시장에서 사과를 사요.
자다|jada|v|눈을 감고 쉬다|to sleep|寝る|睡觉|ngủ|밤 열한 시에 자요.
먹다|meokda|v|음식을 입에 넣어 삼키다|to eat|食べる|吃|ăn|점심을 먹어요.
좋다|jota|a|마음에 들다, 훌륭하다|good, to like|良い|好|tốt, thích|이 노래가 좋아요.
크다|keuda|a|크기가 많다|big|大きい|大|to, lớn|이 가방은 커요.
작다|jakda|a|크기가 적다|small|小さい|小|nhỏ|제 방은 작아요.
빨리|ppalli|d|시간을 적게 들여서|quickly|早く|快|nhanh|빨리 오세요.
많이|mani|d|수나 양이 넉넉하게|a lot|たくさん|很多|nhiều|물을 많이 마셔요.
옷|ot|n|몸에 입는 것|clothes|服|衣服|quần áo|새 옷을 샀어요.
돈|don|n|물건을 사는 데 쓰는 것|money|お金|钱|tiền|돈이 필요해요.
아침|achim|n|해가 뜰 무렵|morning|朝|早晨|buổi sáng|아침에 운동해요.
전화|jeonhwa|n|멀리서 말을 주고받는 것|phone call|電話|电话|điện thoại|어머니께 전화해요.
날씨|nalssi|n|그날의 비·바람·기온 상태|weather|天気|天气|thời tiết|오늘 날씨가 맑아요.
`,
  school: `
학교|hakgyo|n|학생이 배우는 곳|school|学校|学校|trường học|학교에 걸어서 가요.
선생님|seonsaengnim|n|학생을 가르치는 사람|teacher|先生|老师|giáo viên|선생님이 교실에 계세요.
학생|haksaeng|n|학교에서 배우는 사람|student|学生|学生|học sinh, sinh viên|저는 대학교 학생이에요.
교실|gyosil|n|수업을 하는 방|classroom|教室|教室|lớp học|교실이 아주 깨끗해요.
책|chaek|n|글이 담긴 묶음|book|本|书|sách|도서관에서 책을 빌렸어요.
공부하다|gongbuhada|v|지식을 배우고 익히다|to study|勉強する|学习|học|매일 한국어를 공부해요.
시험|siheom|n|실력을 알아보는 일|exam, test|試験|考试|kỳ thi|내일 시험이 있어요.
숙제|sukje|n|집에서 해 오는 과제|homework|宿題|作业|bài tập về nhà|숙제를 다 했어요.
질문|jilmun|n|궁금한 것을 묻는 일|question|質問|提问|câu hỏi|질문이 있어요.
대답|daedap|n|물음에 답하는 말|answer, reply|返事|回答|câu trả lời|선생님께 대답했어요.
읽다|ikda|v|글을 보고 소리 내거나 이해하다|to read|読む|读|đọc|저녁에 소설을 읽어요.
쓰다|sseuda|v|글자를 적다|to write|書く|写|viết|일기를 써요.
듣다|deutda|v|소리를 귀로 받아들이다|to listen|聞く|听|nghe|음악을 들어요.
배우다|baeuda|v|지식이나 기술을 익히다|to learn|習う|学|học|요리를 배워요.
가르치다|gareuchida|v|지식을 알려 주다|to teach|教える|教|dạy|언니가 영어를 가르쳐요.
도서관|doseogwan|n|책을 빌려주는 곳|library|図書館|图书馆|thư viện|도서관은 조용해요.
수업|sueop|n|학생을 가르치는 시간|class, lesson|授業|课|giờ học|수업이 아홉 시에 시작해요.
방학|banghak|n|학교가 쉬는 긴 기간|school vacation|休み|假期|kỳ nghỉ|방학에 여행을 갈 거예요.
졸업|joreop|n|학교 과정을 마치는 일|graduation|卒業|毕业|tốt nghiệp|다음 달에 졸업해요.
외우다|oeuda|v|잊지 않게 기억하다|to memorize|覚える|背|học thuộc|단어를 매일 열 개씩 외워요.
`,
  work: `
회사|hoesa|n|일하는 곳|company|会社|公司|công ty|회사에서 일해요.
회의|hoeui|n|여럿이 모여 의논하는 일|meeting|会議|会议|cuộc họp|오후에 회의가 있어요.
일|il|n|직업, 해야 하는 것|work, job|仕事|工作|công việc|오늘은 일이 많아요.
월급|wolgeup|n|한 달마다 받는 돈|monthly salary|月給|月薪|lương tháng|월급날이 기다려져요.
동료|dongnyo|n|같이 일하는 사람|coworker|同僚|同事|đồng nghiệp|동료가 저를 도와줬어요.
출근하다|chulgeunhada|v|일하러 회사에 가다|to go to work|出勤する|上班|đi làm|아홉 시에 출근해요.
퇴근하다|toegeunhada|v|일을 마치고 돌아가다|to leave work|退勤する|下班|tan làm|여섯 시에 퇴근해요.
약속|yaksok|n|서로 하기로 정한 일|appointment, promise|約束|约定|cuộc hẹn, lời hứa|내일 약속이 있어요.
계획|gyehoek|n|앞으로 할 일을 정한 것|plan|計画|计划|kế hoạch|여행 계획을 세웠어요.
보고서|bogoseo|n|조사한 내용을 적은 글|report|報告書|报告书|báo cáo|보고서를 오늘까지 내야 해요.
면접|myeonjeop|n|사람을 직접 만나 평가하는 일|job interview|面接|面试|phỏng vấn|다음 주에 면접을 봐요.
이력서|iryeokseo|n|학력과 경력을 적은 서류|résumé|履歴書|简历|sơ yếu lý lịch|이력서를 보냈어요.
부탁하다|butakada|v|도움을 요청하다|to ask a favor|頼む|拜托|nhờ vả|친구에게 부탁했어요.
바쁘다|bappeuda|a|할 일이 많아 여유가 없다|busy|忙しい|忙|bận|이번 주는 아주 바빠요.
피곤하다|pigonhada|a|몸이나 마음이 힘들다|tired|疲れている|累|mệt|오늘은 많이 피곤해요.
준비하다|junbihada|v|미리 갖추다|to prepare|準備する|准备|chuẩn bị|발표를 준비해요.
연락하다|yeollakada|v|소식을 전하다|to contact|連絡する|联系|liên lạc|도착하면 연락할게요.
휴가|hyuga|n|일을 쉬는 기간|vacation (leave)|休暇|休假|kỳ nghỉ phép|다음 달에 휴가를 가요.
출장|chuljang|n|일 때문에 다른 곳에 가는 일|business trip|出張|出差|chuyến công tác|부산으로 출장을 가요.
사무실|samusil|n|일을 보는 방|office|事務所|办公室|văn phòng|사무실이 3층에 있어요.
`,
  travel: `
여행|yeohaeng|n|다른 곳을 다니며 즐기는 일|trip, travel|旅行|旅行|du lịch|제주도로 여행을 가요.
공항|gonghang|n|비행기가 뜨고 내리는 곳|airport|空港|机场|sân bay|공항까지 한 시간 걸려요.
비행기|bihaenggi|n|하늘을 나는 탈것|airplane|飛行機|飞机|máy bay|비행기가 열 시에 떠요.
표|pyo|n|탈 수 있다는 증서|ticket|切符|票|vé|기차표를 샀어요.
예약하다|yeyakada|v|미리 약속해 두다|to reserve|予約する|预订|đặt trước|호텔을 예약했어요.
호텔|hotel|n|돈을 내고 자는 곳|hotel|ホテル|酒店|khách sạn|호텔이 바다 근처에 있어요.
지도|jido|n|땅의 모습을 그린 그림|map|地図|地图|bản đồ|지도를 보고 찾아가요.
길|gil|n|사람이 다니는 곳|road, way|道|路|đường|길을 잃었어요.
기차|gicha|n|철길 위를 달리는 탈것|train|汽車|火车|tàu hỏa|기차로 부산에 가요.
지하철|jihacheol|n|땅속을 다니는 전철|subway|地下鉄|地铁|tàu điện ngầm|지하철이 빨라요.
버스|beoseu|n|많은 사람이 타는 차|bus|バス|公交车|xe buýt|버스를 타고 학교에 가요.
택시|taeksi|n|돈을 내고 타는 차|taxi|タクシー|出租车|taxi|택시를 불렀어요.
여권|yeogwon|n|외국에 갈 때 쓰는 증명서|passport|パスポート|护照|hộ chiếu|여권을 가져왔어요.
짐|jim|n|옮기는 물건|luggage|荷物|行李|hành lý|짐이 너무 무거워요.
관광|gwangwang|n|다른 곳의 풍경을 구경하는 일|sightseeing|観光|观光|tham quan|서울에서 관광을 했어요.
사진|sajin|n|카메라로 찍은 모습|photo|写真|照片|ảnh|여기서 사진을 찍어요.
출발하다|chulbalhada|v|길을 떠나다|to depart|出発する|出发|xuất phát|아침 일곱 시에 출발해요.
도착하다|dochakada|v|목적지에 이르다|to arrive|到着する|到达|đến nơi|열두 시에 도착했어요.
숙소|sukso|n|여행 중에 머무는 곳|lodging|宿|住处|chỗ ở|숙소가 깨끗해요.
기념품|ginyeompum|n|여행을 기억하려고 사는 물건|souvenir|お土産|纪念品|quà lưu niệm|가족에게 줄 기념품을 샀어요.
`,
  health: `
건강|geongang|n|몸과 마음이 튼튼한 상태|health|健康|健康|sức khỏe|건강이 제일 중요해요.
병원|byeongwon|n|아픈 사람을 치료하는 곳|hospital|病院|医院|bệnh viện|병원에 가서 검사를 받았어요.
약|yak|n|병을 고치는 물질|medicine|薬|药|thuốc|하루에 세 번 약을 먹어요.
약국|yakguk|n|약을 파는 곳|pharmacy|薬局|药店|hiệu thuốc|약국에서 약을 샀어요.
의사|uisa|n|병을 고치는 사람|doctor|医者|医生|bác sĩ|의사가 천천히 설명해 줬어요.
감기|gamgi|n|기침과 열이 나는 병|cold|風邪|感冒|cảm lạnh|감기에 걸렸어요.
열|yeol|n|몸의 온도가 높은 상태|fever|熱|发烧|sốt|밤새 열이 났어요.
기침|gichim|n|숨을 세게 내뱉는 소리|cough|咳|咳嗽|ho|기침이 계속 나요.
두통|dutong|n|머리가 아픈 증상|headache|頭痛|头痛|đau đầu|두통 때문에 쉬었어요.
아프다|apeuda|a|몸이 괴롭다|to be sick, to hurt|痛い|疼|đau, ốm|배가 아파요.
쉬다|swida|v|몸을 편하게 두다|to rest|休む|休息|nghỉ ngơi|오늘은 집에서 쉬어요.
운동|undong|n|몸을 움직이는 활동|exercise|運動|运动|tập thể dục|매일 저녁에 운동해요.
수면|sumyeon|n|잠을 자는 일|sleep|睡眠|睡眠|giấc ngủ|수면이 부족하면 피곤해요.
식사|siksa|n|끼니로 음식을 먹는 일|meal|食事|用餐|bữa ăn|식사는 천천히 하세요.
체온|che-on|n|몸의 온도|body temperature|体温|体温|thân nhiệt|체온을 재 보세요.
주사|jusa|n|약을 몸에 넣는 일|injection|注射|打针|tiêm|독감 주사를 맞았어요.
예방하다|yebanghada|v|병이 생기지 않게 막다|to prevent|予防する|预防|phòng ngừa|손을 씻어서 감기를 예방해요.
치료|chiryo|n|병을 고치는 일|treatment|治療|治疗|điều trị|치료를 받고 많이 나았어요.
알레르기|allereugi|n|몸이 특정 물질에 반응하는 병|allergy|アレルギー|过敏|dị ứng|저는 땅콩 알레르기가 있어요.
검사|geomsa|n|상태를 살펴보는 일|checkup, test|検査|检查|kiểm tra|건강 검사를 받았어요.
`,
};

function parse(topic, text) {
  return text
    .trim()
    .split('\n')
    .map((line, i) => {
      const f = line.split('|');
      return {
        id: `${topic}-${String(i + 1).padStart(2, '0')}`,
        topic,
        ko: f[0],
        rom: f[1],
        pos: f[2],
        mean: { ko: f[3], en: f[4], ja: f[5], zh: f[6], vi: f[7] },
        ex: f[8],
      };
    });
}

export const VOCAB = TOPICS.flatMap((tp) => parse(tp, RAW[tp]));
