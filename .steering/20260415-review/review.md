# Game Review - 2026-04-15

## スクリーンショット
| 画面 | 時点 | ファイル |
|------|------|---------|
| Title |     | [title.png](screenshots/title.png) |
| Playing | 序盤 (t=27s, 1匹) | [playing_1.png](screenshots/playing_1.png) |
| Playing | 中盤 (t=15s, 3匹+1宝箱, 5 COMBO) | [playing_2.png](screenshots/playing_2.png) |
| Playing | 終盤 (t=4s, 5匹同時, 10 COMBO, HURRY UP) | [playing_3.png](screenshots/playing_3.png) |
| Result |     | [result.png](screenshots/result.png) |

## 撮影方法
xaml-to-png 自動撮影（[render.ps1](render.ps1)）。`{Binding}` を各 state のハードコード値に置換し、WPF で 390×844 @ scale=2 でレンダリング。

---

## 改善提案

### A. ビジュアル・UI
| # | 優先度 | 基準 | 問題 | 画面 | 提案 |
|---|--------|------|------|------|------|
| A1 | 高 | A-3, A-5 | プレイ中、出現したモグラすべてに常時表示の「EPIC/COMMON/LEGEND/RARE」badge + 「+1,000」金額バッジ + 「NEW!/HOT!/TAP!」シールが重畳。実際のガチャ機能はないため、情報量に対してインプットが噛み合わず、「どれを叩くべきか」の視線誘導を阻害。 | playing_1〜3 | バッジは「宝箱」だけ残し、モグラ側は `isChest` 時のみ最小バッジ表示に。`Mole0X` Canvas 内の Rarity/金額/NEW Border を削除し、種類差はスプライトのみで見分けられるようにする。 |
| A2 | 高 | A-6 | 画面間のアートトーンが断絶。Title=広告風（サチュレート赤/金/ピンク＋プレゼンボード風KV）、Playing=パステル草原（緑/茶/空色）、Result=暗いティール+ゴールド。同じゲームに見えない。 | title / playing_* / result | Result の背景グラデを `#FF0a3a2e→#FF1a5040` ではなく、草原の夕焼け（`#FF4A5340→#FF8A7A4E` 程度）に寄せる。Title KV は既に強いので、Playing→Result の遷移を夕暮れ化し、3 画面で 1 つの世界を感じさせる。 |
| A3 | 中 | A-9 | モグラ出現/引っ込みが `Visibility Collapsed↔Visible` の瞬間切替で、ポップアップ感・スカッシュ感がない。Whacked 側だけ Storyboard でスカッシュしているが、「出てくる」側のアニメが無いと体感の反応性が弱い。 | playing_* | 各スロットの `Canvas` に `ScaleTransform` を追加し、`Mole0XVisible` の DataTrigger で 0.3s で `(0,0)→(1.1,1.1)→(1,1)` のバウンスを付与。NoesisGUI ルールに従い Storyboard は `Canvas.Resources` に x:Key 付きで定義。 |
| A4 | 中 | A-1 | カラーパレットが 10 色以上に拡散（ラリティ 4 色 + オレンジ LV + 赤 HURRY + 金 COIN + 緑 HIT + 赤 HOT/NEW）。4〜6 色基準から外れる。 | playing_* | 主色を「金（COINS/reward）」「赤（TIME/HURRY）」「白（HIT/COMBO）」の 3 色に絞り、ラリティ表示を削れば自然に 4〜5 色構成に収束。 |
| A5 | 中 | A-9 | `titleVisible` / `gameOverVisible` の Grid に `FallbackValue=Collapsed` が無く、起動直後の 1 フレームで Visible 既定値描画によるフラッシュの可能性。`PauseOverlayVisible` / `PauseButtonVisible` には付与済みなので不整合。 | title / result | [WhackAMole.xaml:950](scripts/WhackAMole.xaml#L950), [WhackAMole.xaml:967](scripts/WhackAMole.xaml#L967) の `Visibility={Binding …}` に `, FallbackValue=Collapsed` を追加。 |
| A6 | 低 | A-5 | HURRY UP!! が画面下部（y=745）に赤大文字+シェイクで出るが、3×3 グリッド最下段（y=615-735）の叩き判定に被る（TAP 誤認の視線引き）。 | playing_3 | `Canvas.Top` を 20px 程度下げるか、グリッド最上部の Level バッジ横（y=100）へ移動。 |
| A7 | 低 | A-8 | Title KV は強いが、ゲーム本編のビジュアルと乖離が大きく「広告クリック後の期待値」と本編の手触りに落差。 | title | 本編に無いキャラ（王冠モグラ、サングラス）を一部 Playing にも登場させて整合。 |

### B. ゲームプレイ
| # | 優先度 | 基準 | 問題 | 提案 |
|---|--------|------|------|------|
| B1 | 中 | B-5 | スコア表示が `score × 100 = COIN` で、1 ヒット +1,000 表示だが画面上に「+1,000」が永続表示されているため「本当に加算された」瞬間のご褒美感が薄い。 | ヒット時の `HitText` を `+1,000` にして、スコアパネル付近に飛ばす（現在は "NICE!/GREAT!" のみ）。スコアバッジ自体を一瞬スケール 1.2→1.0 でバウンスさせる（`Score` の DataTrigger）。 |
| B2 | 中 | B-7 | Result → 「画面全体タップで再スタート」だが、プレイヤーには「PLAY AGAIN FREE!!」ボタンが押せる印象を与える（実際は全領域タップで再開のため迷わないが、タップ領域の視覚的一致が取れていない）。 | `onTap` の gameOver 分岐でボタン矩形優先ヒット判定を入れ、ボタン外をタップしたときは軽い誘導振動（ボタンを 1.05 にスケールパルス）だけ出す、あるいは「TAP ANYWHERE TO RESTART」を小さく補記。 |
| B3 | 低 | B-5 | 宝箱 MISS（35%）の頻度が高く、序盤 10 秒で 1 回引いて MISS が出るとコンボも 0 に戻り、離脱動機になりうる。 | MISS 率を序盤のみ 20% まで下げる（`CHEST_MISS_RATE_START`/`_END` を追加）、または MISS 時もコンボを維持する（演出で「SAFE!」）。 |

### C. UX・機能
| # | 優先度 | 基準 | 問題 | 提案 |
|---|--------|------|------|------|
| C1 | 中 | C-4 | Result 画面からタイトルへ戻る明示的導線が無い（再プレイ一択）。プレイヤーがキーアートをもう一度見たい・やめたい場合に行き場がない。 | Result StackPanel 下部（[WhackAMole.xaml:1063](scripts/WhackAMole.xaml#L1063) 付近）に「BACK TO TITLE」小ボタン、または右上に小さな ✕ 相当の戻るマークを追加。 |
| C2 | 低 | C-2 | カウントダウン "GET READY!" → "3/2/1/GO!" の間、3×3 の穴位置がまだ見えていない（Playing Canvas は表示だが、モグラは未出現）。初プレイヤー向けに「どこを叩くか」のヒント（矢印・ゴーストモグラ）が無い。 | カウントダウン中に 1 匹だけゴースト（半透明）モグラを "GO!" 0.3s 前に見せて、タップを誘う。 |
| C3 | 低 | C-9 | "SCREENSHOT & SHARE!" ラベルは単なるテキスト。タップで何も起きず、誘発力が弱い。 | タップで Result 全体を 1.0s だけフラッシュし「スクショに良いタイミング」を演出（実際の共有 API は無くてもよい）。 |

### D. SE・BGM
| # | 優先度 | 基準 | 問題 | 対象シーン/イベント | 提案 |
|---|--------|------|------|---------------------|------|
| D1 | 高 | D-7 | [audio/bgm.wav](audio/bgm.wav) が AudioManager の `name.includes('bgm_title'/'bgm_play'/'bgm_result')` マッチングと一致せず、エンティティ命名と結びついていない可能性。実 BGM は `mole_title.mp3` / `mole_playing.mp3` / `mole_result.mp3`。`bgm.wav` は未使用アセットと推定。 | 全BGM | `audio/bgm.wav` + `.assetmeta` を削除、または意図的保留として `audio/README.md` に記録。 |
| D2 | 中 | D-3 | Result 画面遷移で `playClear` と `playGameOver` と `playResultBGM` が連続発火（[WhackAMole.ts:528,531,628,630](scripts/WhackAMole.ts#L528)）。まず `gameOver()` で gameover SE + result BGM、その後 scoreCountup 完了で clear SE + result BGM を再度呼ぶため、二重発火と BGM 再スタートの可能性。 | GameOver → Result | `playResultBGM` は `gameOver()` の 1 回のみに集約。`updateScoreCountUp` 完了時は `playClear` のみ発火。`switchBGM` 側で同一 target は scale のみ更新するロジックがあるので現状も破綻はしていないが、意図的でなければ整理する。 |
| D3 | 低 | D-3 | ミス（モグラが叩かれず引っ込む）で `playMiss` が毎回鳴る。終盤 5 匹同時が常時出入れしている状況では耳障りになりやすい。 | playing_3 | Miss SE にクールダウン（例: 0.3s）を導入。combo と同じパターン。 |

### E. コード品質
| # | 優先度 | 基準 | 問題 | 提案 |
|---|--------|------|------|------|
| E1 | 中 | E-4, E-8 | [WhackAMole.xaml:256-617](scripts/WhackAMole.xaml#L256-L617) で 9 スロット × (モグラ / 宝箱 / 開いた宝箱 / 叩かれ) = 36 個の Canvas/Border が手書き重複。ViewModel 側も 9×4 = 36 個の bool プロパティ（[WhackAMole.ts:152-236](scripts/WhackAMole.ts#L152-L236)）。XAML 行数 1094 のうち約 400 行が同一パターン。 | NoesisGUI は `ItemsControl` + `DataTemplate` を限定的にサポート。もしくは PowerShell 等で XAML を生成してビルド前に展開する仕組みにして、源泉はテンプレ 1 箇所に集約する。今回 state 切替が 36 プロパティあるため保守コストが高い。 |
| E2 | 中 | E-8 | モグラ Canvas の Visibility が `Collapsed↔Visible` で頻繁に切替わる。[noesisgui-pitfalls.md](C:/Users/umezy/mhs-workflows/project-kit/junction/.claude/rules/noesisgui-pitfalls.md) に記載の 1 フレームグリッチ要因に該当。特に `Mole0XVisible` は秒間複数回切替。 | `Mole0XVisible` を number (`Mole0XOp: 0/1`) に変更し、Canvas を `Opacity` バインドに切替。レイアウトツリーから除外しないためグリッチが出ない。A3 のバウンスアニメとも相性が良い。 |
| E3 | 低 | E-5 | [WhackAMole.ts:875-894](scripts/WhackAMole.ts#L875-L894) で毎フレーム 12 パーティクル × 3 プロパティ = 36 回の `this.viewModel.PXXX = …` 代入。アクティブでないパーティクルも毎フレーム `Op=0` を書き戻している。 | `if (!p.active && this.viewModel[`P${i}Op`] === 0) continue;` でスキップ（ただし NoesisGUI のダーティフラグに依存）。または `syncViewModel` 側でスロット未更新ならスキップ。 |
| E4 | 低 | E-6 | [WhackAMole.ts:100-103](scripts/WhackAMole.ts#L100-L103) の `MoleType` 0〜5 を定義しているが、XAML は slot 固定の PNG を描画しており `type` フィールドは実質使われていない（slot→type のマッピング `SLOT_TYPES` だけ）。 | `MoleType` / `type` フィールドを削除するか、将来のランダム type 切替を実装するなら `MoleTypeXX` ViewModel プロパティを追加して実際に使う。 |
| E5 | 低 | E-2 | [WhackAMole.ts:785-790](scripts/WhackAMole.ts#L785-L790) の gacha roll 閾値 `0.35 / 0.60 / 0.78 / 0.90 / 0.97` と報酬 `0/10/30/50/100/200` が直書き。B3 の提案と併せて Constants 化。 | `WhackAMoleConstants.ts` に `CHEST_GACHA_TABLE` を追加。 |

---

## スナッカブル品質サマリ
| 観点 | 達成度 | 根拠 |
|------|--------|------|
| 品質 (Quality) | ◯ | A 系 (一貫性): 画面間トーン差あり (A2) / 情報過多 (A1) の 2 点が減点。B 系 (コアループ): 2軸難度・3×3配置・Pause/Countdown 完備で強い。D 系: SE/BGM 充実、未使用 `bgm.wav` 可能性 (D1) と SE 二重発火 (D2)。E 系: 定数集約・state 一元化は◎、Visibility glitch リスク (E2)。全体達成率 ~75%。 |
| 粘着性・継続 | ◯ | B-1 (KV+hammer で即理解) / B-4 (TIME/COINS 明瞭) / B-9 (30 秒) 合格。B-7 (ワンタップ再開) はほぼ合格だが C1 で戻る導線不足 / C-9 (SCREENSHOT & SHARE) はテキストのみ。達成率 ~70%。 |
| その他 | ◎ | A-8 キーアート: kv.png が広告クリエイティブ水準で強力。A-10 名前: "WHACK-A MOLE" は IP 非侵害・明示的。C-8: Portrait 390×844 + セーフエリア (Canvas.Top ≥ 93) 遵守。 |

## 特に効果が大きい改善 TOP 3
1. **A1 モグラ常時バッジ削減** — Playing のノイズ源を除けばコア視線（モグラ→タップ）が一発で通り、「どのモグラを狙うか」が 10s 以内に明快になる。宝箱だけバッジが残ることで逆にレア感が際立つ。
2. **A2/A3 画面間トーン統一 + モグラポップアップ演出** — Title→Playing→Result の世界観が繋がり、各 Hit のゲームフィールがスカッシュ側だけでなく出現側にも出ることで、叩く気持ち良さが大幅に増す。
3. **D1/D2 音声整理（bgm.wav 整理 + Result SE 整理）** — 未使用アセットの掃除と二重発火の除去で「洗練されている」印象が出る。特に Result の音が整うとゲーム全体の最終印象が引き締まる。

---

## 次アクション推奨
- **ビジュアル系 (A1/A2/A3/A4)** → [mhs-2d-polish](../../.claude/skills/) スキルで一括磨き上げが有効。
- **音声整理 (D1/D2/D3)** → [mhs-audio-setup](../../.claude/skills/) で `space.hstf` の子エンティティ構成を確認。
- **機能追加 (C1/C2/E1)** → [mhs-feature](../../.claude/skills/) で段階的実装。

---

## ステータス
| # | 提案 | 状態 |
|---|------|------|
| A1 | モグラ常時バッジ削減 | 未着手 |
| A2 | 画面間カラートーン統一 | 未着手 |
| A3 | モグラ出現ポップアップ演出 | 未着手 |
| A4 | カラーパレット 4〜5 色収束 | 未着手 |
| A5 | FallbackValue=Collapsed 付与 | 未着手 |
| A6 | HURRY UP 位置調整 | 未着手 |
| A7 | KV キャラを本編にも登場 | 未着手 |
| B1 | ヒット時 +1,000 テキスト飛ばし | 未着手 |
| B2 | Result ボタンヒット領域整合 | 未着手 |
| B3 | 宝箱 MISS 率調整 | 未着手 |
| C1 | Result→Title 導線追加 | 未着手 |
| C2 | カウントダウン中ゴースト表示 | 未着手 |
| C3 | SHARE ラベルにフラッシュ演出 | 未着手 |
| D1 | bgm.wav 整理 | 未着手 |
| D2 | Result SE 二重発火整理 | 未着手 |
| D3 | Miss SE クールダウン | 未着手 |
| E1 | モグラ XAML の生成化 | 未着手 |
| E2 | Visibility → Opacity 移行 | 未着手 |
| E3 | パーティクル同期スキップ | 未着手 |
| E4 | 未使用 MoleType 整理 | 未着手 |
| E5 | Gacha table の Constants 化 | 未着手 |
