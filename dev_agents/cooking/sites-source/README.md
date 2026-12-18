# 우리집 한끼 Sites 시안 보관본

2026년 12월 18일 기준으로 각 Sites 저장소의 `dist/`에 있는 정적 파일을 보관한다. 배포 설정과 Git 이력은 포함하지 않는다.

| 시안 | Sites 원본 커밋 | 파일 수 |
|---|---|---:|
| [hankki-pair](hankki-pair/dist/) · [냉장고와 양념](../docs/hankki-design.md) · [비공개 Sites](https://hankki-pair.eongyeonglee95.chatgpt.site/) | `79744efc6d51fd841c686e65a546e3da72f92275` | 24 |
| [hankki-fridge](hankki-fridge/dist/) · [냉장고 세 가지](../docs/hankki-design.md) · [비공개 Sites](https://hankki-fridge.eongyeonglee95.chatgpt.site/#inside) | `209650ffa1ebf17f33e519c735fde84da87bcfc9` | 23 |
| [hankki-najeon](hankki-najeon/dist/) · [자개농 세 시안](../docs/hankki-design.md) · [비공개 Sites](https://hankki-najeon.eongyeonglee95.chatgpt.site) | `57a1fd47149c9dbe56a3a23f0e7dca953005e6e3` | 22 |
| [hankki-tonight](hankki-tonight/dist/) · [앱 전용 덱](../docs/tonight.md) · [토마토 식탁과 네 시안](../docs/table-styles.md) | `484329385567381764d824d588109f4c0f7da4da` | 54 |
| [hankki-moon-pantry](hankki-moon-pantry/dist/) | `bf9961007ed033da6513c1537976ce86bc69cae9` | 48 |
| [our-table-feedback](our-table-feedback/dist/) | `191dad8de8d6eb0aa5c21fbc800270af1b691d08` | 40 |
| [hankki-dalhangari](hankki-dalhangari/dist/) | `5cdcf5062a645e5711cadebd22f3704af590cd4d` | 46 |

요리 폴더에서 아래 명령을 실행한 뒤 [로컬 미리보기](http://127.0.0.1:4191/)를 연다. 다른 시안은 명령의 폴더 이름을 바꿔서 확인한다.

```sh
python3 -m http.server 4191 --bind 127.0.0.1 --directory sites-source/hankki-moon-pantry/dist
```
