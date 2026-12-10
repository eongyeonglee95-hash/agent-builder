'use strict';

// Curated prompts for the prototype. No AI generation or assessment is implied.
window.WRITING_TOPICS = [
  {
    id: 'small-change', label: 'Habits', name: '바꾸고 싶은 작은 습관', title: 'A small change, a better day.',
    description: '바꾸고 싶은 습관 하나를 떠올려 보세요. 작은 이야기에서 시작해, 내일의 나에게 닿는 글을 써봐요.',
    questions: [
      ['What is one habit you would like to change?', '바꾸고 싶은 습관 한 가지는 무엇인가요?', 'One habit I would like to change is…'],
      ['When did this habit affect your day?', '그 습관이 하루에 영향을 줬던 경험이 있나요?', 'I remember a day when…'],
      ['Why is this change important to you?', '이 변화가 나에게 중요한 이유는 무엇인가요?', 'This change matters to me because…'],
      ['What small step could you take tomorrow?', '내일 실천할 수 있는 작은 행동은 무엇인가요?', 'Tomorrow, I could start by…']
    ]
  },
  {
    id: 'quiet-place', label: 'Places', name: '마음이 편해지는 장소', title: 'Somewhere I can just be.',
    description: '생각만 해도 마음이 편안해지는 곳이 있나요? 그곳의 풍경과 나의 기분을 영어로 담아보세요.',
    questions: [
      ['Where do you go when you need a break?', '쉬고 싶을 때 어디에 가나요?', 'When I need a break, I usually go to…'],
      ['What can you see, hear, or smell there?', '그곳에서 무엇을 보고, 듣고, 냄새 맡을 수 있나요?', 'The first thing I notice is…'],
      ['How do you feel when you spend time there?', '그곳에서 시간을 보내면 어떤 기분이 드나요?', 'Spending time there makes me feel…'],
      ['Who would you like to take there, and why?', '누구와 함께 가고 싶은가요? 그 이유는 무엇인가요?', 'I would love to take… there because…']
    ]
  },
  {
    id: 'good-meal', label: 'Food', name: '기억에 남는 한 끼', title: 'More than just a meal.',
    description: '음식에는 이야기가 담겨 있죠. 맛있었던 한 끼와 그 시간을 함께 떠올려 보세요.',
    questions: [
      ['What is a meal you still remember?', '아직도 기억에 남는 식사는 무엇인가요?', 'A meal I still remember is…'],
      ['Where were you, and who were you with?', '어디에서 누구와 함께 먹었나요?', 'I was at… with…'],
      ['What made that meal special?', '그 식사가 특별했던 이유는 무엇인가요?', 'What made it special was…'],
      ['How would you recreate that experience?', '그 시간을 다시 만들어 본다면 어떻게 할까요?', 'If I could recreate that experience, I would…']
    ]
  },
  {
    id: 'free-day', label: 'Free time', name: '온전히 나를 위한 하루', title: 'A day that is all mine.',
    description: '해야 할 일이 하나도 없는 하루가 생긴다면? 나에게 좋은 하루가 어떤 모습인지 써보세요.',
    questions: [
      ['How would you spend a completely free day?', '완전히 자유로운 하루를 어떻게 보내고 싶나요?', 'If I had a completely free day, I would…'],
      ['What would you do first in the morning?', '아침에 가장 먼저 무엇을 할 건가요?', 'The first thing I would do is…'],
      ['Why would these activities make you happy?', '그 일들이 나를 행복하게 하는 이유는 무엇인가요?', 'These activities would make me happy because…'],
      ['What part of this day could you enjoy this week?', '그 하루의 일부를 이번 주에 실천할 수 있을까요?', 'This week, I could make time for…']
    ]
  },
  {
    id: 'learn-something', label: 'Learning', name: '새롭게 배우고 싶은 것', title: 'The joy of being a beginner.',
    description: '처음이라서 설레는 일이 있나요? 배우고 싶은 것과 그 이유를 나만의 문장으로 이야기해 보세요.',
    questions: [
      ['What is something new you would like to learn?', '새롭게 배우고 싶은 것은 무엇인가요?', 'Something I would like to learn is…'],
      ['What first made you interested in it?', '처음 관심을 갖게 된 계기는 무엇인가요?', 'I became interested in it when…'],
      ['What do you think would be the hardest part?', '어떤 부분이 가장 어려울 것 같나요?', 'I think the hardest part would be…'],
      ['How could you begin this month?', '이번 달에 어떻게 시작해 볼 수 있을까요?', 'My first step this month could be…']
    ]
  },
  {
    id: 'kindness', label: 'Kindness', name: '작지만 고마웠던 순간', title: 'A little kindness stays.',
    description: '누군가의 작은 행동이 하루를 바꿔놓기도 해요. 기억에 남는 고마운 순간을 적어보세요.',
    questions: [
      ['What is a small act of kindness you remember?', '기억에 남는 작은 친절은 무엇인가요?', 'A small act of kindness I remember is…'],
      ['What was happening before that moment?', '그 순간 전에는 어떤 일이 있었나요?', 'Before that moment, I was…'],
      ['How did it change the way you felt?', '그 친절은 내 기분을 어떻게 바꿨나요?', 'After that, I felt… because…'],
      ['How could you pass that kindness on?', '그 친절을 다른 사람에게 어떻게 나눌 수 있을까요?', 'I could pass that kindness on by…']
    ]
  },
  {
    id: 'this-week', label: 'This week', name: '이번 주의 작은 발견', title: 'Looking back, moving forward.',
    description: '지나간 일주일에서 한 장면을 골라보세요. 무슨 일이 있었고, 무엇을 느꼈는지 차근차근 써봐요.',
    questions: [
      ['What was one memorable moment from this week?', '이번 주에 기억에 남는 순간은 무엇인가요?', 'One memorable moment from this week was…'],
      ['What happened, and how did you respond?', '무슨 일이 있었고, 나는 어떻게 반응했나요?', 'When it happened, I…'],
      ['What did you learn about yourself?', '그 일을 통해 나에 대해 무엇을 알게 됐나요?', 'I learned that I…'],
      ['What would you like to do differently next week?', '다음 주에는 무엇을 다르게 해보고 싶나요?', 'Next week, I would like to…']
    ]
  }
];
