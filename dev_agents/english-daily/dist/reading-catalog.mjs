// Original learning adaptations. Source articles were checked on 2026-12-07.
// Bump an article's version when changing its content; saved readings keep their old version.
export const READING_CATEGORIES = [
  { id: 'psychology', name: '심리·생각' },
  { id: 'science', name: '과학·자연' },
  { id: 'technology', name: '기술·AI·일' },
  { id: 'culture', name: '문화·예술' },
  { id: 'entertainment', name: '연예·방송' },
  { id: 'travel', name: '여행·장소' },
  { id: 'food', name: '음식·취향' },
  { id: 'life', name: '생활·관계' }
];

export const READING_ARTICLES = [
  {
    id: 'article-walking-ideas', version: 1, category: 'psychology',
    title: 'Let your ideas take a walk.', titleKo: '아이디어도 산책이 필요해',
    tags: ['walking', 'creativity', 'habits', 'work'],
    source: { publisher: 'Stanford Report', title: 'Stanford study finds walking improves creativity', url: 'https://news.stanford.edu/stories/2014/04/walking-vs-sitting-042414', publishedAt: '2014-04-24', checkedAt: '2026-12-07' },
    paragraphs: [
      'Imagine being stuck on a problem at your desk. You stand up, walk around, and suddenly think of a different approach. A Stanford study published in 2014 explored this familiar experience. Participants produced more creative ideas while walking than while sitting. Even walking indoors on a treadmill helped, so a beautiful view was not the whole explanation.',
      'There was an important limit: walking helped people generate possibilities, but it did not improve every kind of thinking. Finding one correct answer was a different task. A walk may be useful when you need fresh options, rather than a perfect solution. What would happen if your next brainstorming session started with a short walk?'
    ],
    summaryKo: '걷기는 여러 아이디어를 떠올리는 데 도움이 됐지만, 정답 하나를 찾는 모든 과제에 효과가 있었던 것은 아니에요.',
    promptKo: '산책과 아이디어의 관계를 읽었어요. 이제 나의 생각 습관을 이야기해 봐요.',
    vocabulary: [['come up with', '떠올리다'], ['a different approach', '다른 접근 방식'], ['be stuck on', '~에서 막히다']],
    questions: [
      ['When might a walk help you think?', '어떤 때 산책이 생각하는 데 도움이 될까요?', 'A short walk might help me when…'],
      ['Where were you when you last had a good idea?', '최근 좋은 아이디어가 떠올랐을 때 어디에 있었나요?', 'I had an idea while I was…'],
      ['Would you try a walking meeting? Why?', '걸으면서 하는 회의를 해보고 싶나요? 왜 그런가요?', 'I would try a walking meeting because…'],
      ['What small change could help your next creative task?', '다음 창의적인 작업에 어떤 작은 변화를 줘볼까요?', 'Next time I need a new idea, I will…']
    ]
  },
  {
    id: 'article-drifting-moon', version: 1, category: 'science',
    title: 'The Moon is slowly moving away.', titleKo: '달은 조금씩 멀어지는 중',
    tags: ['moon', 'space', 'change', 'time'],
    source: { publisher: 'NASA Science', title: '10 Things: What We Learn About Earth By Studying the Moon', url: 'https://science.nasa.gov/solar-system/moon/10-things-what-we-learn-about-earth-by-studying-the-moon/', checkedAt: '2026-12-07' },
    paragraphs: [
      'The Moon looks like a reliable neighbor. It returns to the night sky, changes shape, and appears again each month. Yet its relationship with Earth is slowly changing. According to NASA, interactions between Earth and the Moon through tides push the Moon about 3.8 centimeters farther away each year. That is a tiny distance compared with the enormous space between them.',
      'You cannot notice this movement by looking up for a few nights. The change becomes meaningful over much longer periods. Think of it as an invitation to notice slow changes in your own life. A small action can feel invisible today, even when its effects gradually become easier to see.'
    ],
    summaryKo: '달은 조석 상호작용으로 매년 약 3.8cm씩 멀어져요. 아주 느린 변화라는 점에서 내 삶의 작은 변화도 떠올려 봐요.',
    promptKo: '눈에 잘 보이지 않는 변화도 있어요. 내 생활의 느린 변화를 떠올려 봐요.',
    vocabulary: [['little by little', '조금씩'], ['over time', '시간이 지나면서'], ['notice a change', '변화를 알아차리다']],
    questions: [
      ['What surprised you about the Moon?', '달에 관해 어떤 점이 놀라웠나요?', 'I was surprised to learn that…'],
      ['What has changed slowly in your life?', '내 삶에서 천천히 달라진 것은 무엇인가요?', 'Over the past few years, I have…'],
      ['Why can small changes be difficult to notice?', '작은 변화는 왜 알아차리기 어려울까요?', 'Small changes can be difficult to notice because…'],
      ['What would you like to look back on a year from now?', '일 년 후 어떤 변화를 돌아보고 싶나요?', 'A year from now, I hope to see…']
    ]
  },
  {
    id: 'article-ai-stories', version: 1, category: 'technology',
    title: 'A helpful idea, a familiar story.', titleKo: 'AI가 도와준 이야기는 닮아갈까?',
    tags: ['AI', 'creativity', 'writing', 'originality', 'work'],
    source: { publisher: 'UCL News', title: 'AI boosts individual creativity – at the expense of less varied content', url: 'https://www.ucl.ac.uk/news/2024/jul/ai-boosts-individual-creativity-expense-less-varied-content', publishedAt: '2024-07-19', checkedAt: '2026-12-07' },
    paragraphs: [
      'An empty page can be uncomfortable. Would an idea from AI make it easier to begin? In a 2024 experiment, researchers asked people who were not professional writers to create very short stories. Some could receive starting ideas from AI. Readers rated the assisted stories as more creative and enjoyable on average, with larger benefits for some less creative writers.',
      'But there was a trade-off. Stories produced with AI help were more similar to one another. Better results for individual writers did not necessarily mean a more varied collection of stories. This experiment raises an interesting question for everyday work: how can you accept useful help while keeping the details, surprises, and opinions that make something yours?'
    ],
    summaryKo: '이 실험에서는 AI 아이디어가 개별 이야기 평가에 도움을 줬지만, 이야기들끼리 더 비슷해지는 경향도 있었어요.',
    promptKo: '도움을 받는 것과 내 목소리를 지키는 것. 그 사이의 균형을 써봐요.',
    vocabulary: [['a starting point', '출발점'], ['a trade-off', '하나를 얻으며 다른 것을 포기하는 관계'], ['in my own voice', '나만의 목소리로']],
    questions: [
      ['Would you ask AI for a starting idea? Why?', '첫 아이디어를 AI에게 부탁하고 싶나요? 왜 그런가요?', 'I would ask AI for an idea when…'],
      ['When has someone else’s suggestion helped you?', '다른 사람의 제안이 도움이 됐던 적이 있나요?', 'A suggestion helped me when…'],
      ['What makes a story feel personal to you?', '어떤 점이 이야기를 그 사람답게 느끼게 하나요?', 'A story feels personal when…'],
      ['How would you use AI without losing your own voice?', '내 목소리를 잃지 않으면서 AI를 어떻게 쓸까요?', 'I could use AI for…, but I would add…']
    ]
  },
  {
    id: 'article-flamenco', version: 1, category: 'culture',
    title: 'A conversation without words.', titleKo: '말 없이도 전해지는 플라멩코',
    tags: ['music', 'dance', 'Spain', 'emotion', 'community'],
    source: { publisher: 'UNESCO', title: 'Flamenco', url: 'https://ich.unesco.org/en/lists?RL=00363', checkedAt: '2026-12-07' },
    paragraphs: [
      'Think of a performance where a voice, a guitar, and the sound of feet all seem to answer one another. Flamenco brings together singing, dancing, and instrumental music. It is strongly associated with Andalusia in southern Spain. The Gitano, or Roma, community has played an essential role in its development.',
      'Flamenco can express joy, sadness, and other powerful feelings. It also lives beyond a stage: families, social groups, and clubs help pass it on. You may not understand every lyric, yet the rhythm and movement can still reach you. Imagine sharing a favorite song with someone who does not speak your language. Which part of the experience would you hope they could feel?'
    ],
    summaryKo: '노래·춤·연주가 어우러지는 플라멩코는 공동체 안에서 전해져요. 가사를 모두 몰라도 감정이 전해질 수 있죠.',
    promptKo: '언어를 넘어 전해지는 감정. 나에게 의미 있는 음악이나 공연을 떠올려 봐요.',
    vocabulary: [['pass something on', '~을 전해주다'], ['express a feeling', '감정을 표현하다'], ['bring people together', '사람들을 하나로 모으다']],
    questions: [
      ['Can music move you without familiar words?', '가사를 몰라도 음악에 감동할 수 있나요?', 'Music can move me even when…'],
      ['Describe a performance or song you remember.', '기억에 남는 공연이나 노래를 이야기해 주세요.', 'One song I remember is…'],
      ['What tradition would you like to share with a visitor?', '방문객에게 어떤 문화를 소개하고 싶나요?', 'I would like to share… because…'],
      ['How would you describe its feeling in three sentences?', '그 느낌을 세 문장으로 어떻게 설명할까요?', 'At first, it feels… Then…']
    ]
  },
  {
    id: 'article-soundwalk', version: 1, category: 'travel',
    title: 'Visit a place with your ears.', titleKo: '귀로 떠나는 작은 여행',
    tags: ['travel', 'listening', 'walking', 'attention', 'places'],
    source: { publisher: 'U.S. National Park Service', title: 'Young Sound Seekers Soundwalk', url: 'https://www.nps.gov/teachers/classrooms/young-sound-seekers-soundwalk.htm', checkedAt: '2026-12-07' },
    paragraphs: [
      'Travel often begins with a list of things to see. A soundwalk offers another starting point: things to hear. The U.S. National Park Service describes a simple version as exploring a place quietly while paying attention to its sounds. Your own footsteps belong to that soundscape too. You do not need to travel far; a city park can be an interesting setting.',
      'The same route may sound different in the morning, after rain, or during another season. Listening gives you a reason to slow down and notice these changes. Imagine describing your neighborhood without mentioning how anything looks. Would you write about birds, buses, voices, or the quiet moments between them?'
    ],
    summaryKo: '사운드워크는 소리에 집중하며 장소를 경험하는 산책이에요. 같은 길도 시간과 날씨에 따라 다르게 들릴 수 있어요.',
    promptKo: '사진 대신 소리로 기억하는 장소. 나의 동네나 여행지를 묘사해 봐요.',
    vocabulary: [['pay attention to', '~에 주의를 기울이다'], ['in the distance', '멀리서'], ['remind me of', '~을 떠올리게 하다']],
    questions: [
      ['Which sound would you notice near your home?', '집 근처에서 어떤 소리가 먼저 들릴까요?', 'Near my home, I often hear…'],
      ['What sound reminds you of a place you visited?', '어떤 소리가 다녀온 장소를 떠올리게 하나요?', 'The sound of… reminds me of…'],
      ['Would a quiet walk change how you experience a city?', '조용히 걸으면 도시를 경험하는 방식이 달라질까요?', 'A quiet walk might help me notice…'],
      ['Describe a short listening route you would like to try.', '소리에 집중하며 걸어보고 싶은 짧은 경로를 써주세요.', 'I would start at… and walk toward…']
    ]
  },
  {
    id: 'article-kimjang', version: 1, category: 'food',
    title: 'More than a recipe.', titleKo: '김장에 담긴 것은 김치만이 아니야',
    tags: ['food', 'kimchi', 'sharing', 'tradition', 'community'],
    source: { publisher: 'UNESCO', title: 'Kimjang, making and sharing kimchi in the Republic of Korea', url: 'https://ich.unesco.org/en/decisions/8.COM/8.23', checkedAt: '2026-12-07' },
    paragraphs: [
      'A recipe explains what goes into a dish. It may say much less about the people around the table. Kimjang, the Korean tradition of making and sharing kimchi, brings those people into the story. In late autumn, communities prepare large amounts together for the winter. UNESCO recognized this tradition as intangible cultural heritage in 2013.',
      'The activity is about preparing food, but sharing is part of it too. Imagine describing a food tradition to a friend who has never experienced it. You could list the ingredients, or you could describe who gathers, what people talk about, and how the food is shared. The second story might reveal something that a recipe alone cannot.'
    ],
    summaryKo: '김장은 함께 만들고 나누는 전통이에요. 음식에 얽힌 사람과 경험은 조리법만으로는 다 전해지지 않아요.',
    promptKo: '맛있는 음식 뒤에는 어떤 사람이 있나요? 음식과 함께 남은 기억을 써봐요.',
    vocabulary: [['prepare together', '함께 준비하다'], ['share a meal', '식사를 함께하다'], ['a family tradition', '가족의 전통']],
    questions: [
      ['What makes preparing food together meaningful?', '함께 음식을 만드는 일이 왜 의미 있을까요?', 'Preparing food together can…'],
      ['Who taught you something about food?', '음식에 관한 무언가를 누구에게 배웠나요?', 'I learned how to… from…'],
      ['Which food carries a personal memory for you?', '어떤 음식에 나만의 기억이 담겨 있나요?', 'Whenever I eat…, I remember…'],
      ['How would you introduce that food to a new friend?', '새 친구에게 그 음식을 어떻게 소개할까요?', 'I would tell my friend that…']
    ]
  },
  {
    id: 'article-repair-cafe', version: 1, category: 'life',
    title: 'A second life for a favorite thing.', titleKo: '고장 난 물건에게 두 번째 기회를',
    tags: ['repair', 'community', 'learning', 'sustainability', 'possessions'],
    source: { publisher: 'Repair Café International', title: 'About Repair Café', url: 'https://www.repaircafe.org/en/about/', checkedAt: '2026-12-07' },
    paragraphs: [
      'A broken object can feel like the end of a story. At a Repair Café, it can become the beginning of a conversation. Visitors bring damaged belongings and work with volunteers who have repair skills. Clothes, bicycles, and household objects may all arrive at the same gathering. The idea is to learn together as well as to fix things.',
      'The first Repair Café took place in Amsterdam in 2009. Its approach invites people to look again at what they already own. Imagine bringing a favorite jacket with a broken zipper. Would repairing it simply save a purchase, or would it preserve a memory? Sometimes the value of an object is difficult to explain with a price tag.'
    ],
    summaryKo: '리페어 카페에서는 고장 난 물건을 가져와 봉사자와 함께 고치며 배워요. 물건의 가치를 다시 바라보는 계기가 되죠.',
    promptKo: '오래 쓰고 싶은 물건 하나. 그 물건의 가치를 나의 말로 설명해 봐요.',
    vocabulary: [['give it another chance', '다시 한번 기회를 주다'], ['hold on to', '~을 간직하다'], ['learn from someone', '누군가에게 배우다']],
    questions: [
      ['What would you bring to a Repair Café?', '리페어 카페에 어떤 물건을 가져가고 싶나요?', 'I would bring my… because…'],
      ['Which old possession matters to you?', '오래된 물건 중 무엇이 소중한가요?', 'I have kept my… for…'],
      ['When would you repair something instead of replacing it?', '언제 새로 사는 대신 고치고 싶을까요?', 'I would choose to repair something if…'],
      ['What practical skill would you like to learn or share?', '어떤 실용적인 기술을 배우거나 나누고 싶나요?', 'I would like to learn how to…']
    ]
  },
  {
    id: 'article-qr-code', version: 1, category: 'technology',
    title: 'A small square with a big job.', titleKo: '작은 QR 코드가 바꾼 일상',
    tags: ['technology', 'design', 'QR code', 'invention', 'work'],
    source: { publisher: 'DENSO WAVE', title: 'History of QR Code', url: 'https://www.qrcode.com/en/history/', checkedAt: '2026-12-07' },
    paragraphs: [
      'You may scan a QR code without giving its design much thought. DENSO WAVE released the code in 1994 after developing a way to store more information and read it quickly. The distinctive square patterns help a reader locate the code and recognize its direction. Those small details solve a very practical problem.',
      'The code was adopted in the car industry before becoming familiar in many other settings. Its history offers a useful design question: what repeated annoyance could become easier with a better tool? Think about one small task you perform every day. A useful invention does not always begin with a dramatic idea. It can begin by paying close attention to an ordinary difficulty.'
    ],
    summaryKo: 'QR 코드는 정보를 더 많이 담고 빨리 읽으려는 필요에서 나왔어요. 일상의 작은 불편도 발명의 출발점이 될 수 있죠.',
    promptKo: '당연하게 쓰는 기술에도 시작이 있어요. 내 일상의 작은 불편을 찾아봐요.',
    vocabulary: [['make it easier to', '~하기 쉽게 만들다'], ['solve a problem', '문제를 해결하다'], ['take for granted', '당연하게 여기다']],
    questions: [
      ['Where did you last use a QR code?', '가장 최근 어디에서 QR 코드를 썼나요?', 'The last time I used a QR code was…'],
      ['Which everyday tool do you take for granted?', '당연하게 여기며 쓰는 도구는 무엇인가요?', 'I rarely think about how useful… is.'],
      ['What small task feels more difficult than it should?', '필요 이상으로 번거롭게 느껴지는 작은 일은 무엇인가요?', 'It takes too much effort to…'],
      ['Describe a simple tool that could help with that task.', '그 일을 도울 간단한 도구를 상상해 설명해 주세요.', 'My tool would make it easier to…']
    ]
  }
];
