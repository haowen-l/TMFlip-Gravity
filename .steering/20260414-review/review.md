# Game Review - 2026-04-14

## スクリーンショット
| 画面 | 時点 | ファイル |
|------|------|---------|
| Title |     | screenshots/title.png |
| Playing | 序盤 (2穴, t=28s) | screenshots/playing_1.png |
| Playing | 中盤 (4穴+チェスト+COMBO, t=18s) | screenshots/playing_2.png |
| Playing | 終盤 (多穴+HURRY+JACKPOT, t=3s) | screenshots/playing_3.png |
| Result | SSS+ / 8500 COINS | screenshots/result.png |

## 撮影方法
xaml-to-png 自動撮影（`.steering/20260414-review/render.ps1`）。
`titleVisible`/`gameFieldVisible`/`gameOverVisible` と各 `MoleXXVisible` / `ChestXXVisible` / `HurryOp` / `ComboOp` / `RewardOp` 等のバインディングを PowerShell 正規表現で静的リテラルへ差し替えた状態のスナップショット。アニメーションは静止フレーム。

---

## 改善提案

### A. ビジュアル・UI
| # | 優先度 | 基準 | 問題 | 画面 | 提案 |
|---|--------|------|------|------|------|
| A1 | 高 | A-8 | タイトル画面に**キーアート（もぐら本体）が一切無い**。 `image/mole_*.png` 資産は既にあるのに全てテキストバナーのみで、ストアサムネイル化できる絵が成立していない。 | title | `PLAY NOW!!` ボタン上に 3x3 もぐらが顔を出すビジュアル、または巨大な helmet もぐらをセンターに配置。ロゴと合わせて 1 枚絵になる構図にする。 |
| A2 | 中 | A-1, A-6 | タイトル／リザルトは紫〜濃紺グラデ、プレイ画面は空〜草原の明るいポップ調でトーンが乖離。同じゲームに見えない。 | title, result | リザルトの背景を `bg.png` の草原ベース（blur or 夜寄せ）に変更するか、タイトルに草原の薄いシルエットを入れて世界観を接続する。 |
| A3 | 中 | A-3, A-5 | プレイ中盤で `GREAT!!` ヒットテキストと中央もぐらが重なり、終盤では `HURRY UP!!` + `12 COMBO!!` + `JACKPOT!!` が画面中央に同時集中してノイズ化。どれを読むべきか不明。 | playing_2, playing_3 | ヒットテキストは穴の**斜め上 60px** に出して中央回避。COMBO は上部 HUD 近く（y=150-180）、HURRY は下部に固定する等、z/yレイヤーを分離。 |
| A4 | 中 | A-2 | プレイ HUD の `LV.11`・`COINS`・`TIME` が同程度の視覚ウェイトで、最重要情報（残り時間）の優先度が分からない。 | playing_* | TIME を 40px+赤アウトラインにしつつ LV バッジは 18px 程度に縮小。スコアとタイマーの階層を明確化。 |
| A5 | 中 | A-1 | もぐらバッジ色が 6 色（紫／灰／青／緑／金／橙）＋ HUD 黄金＋ HURRY 赤＋ボタン緑と 8〜9 色使いで統一感が薄い。 | playing_* | レアリティ 4 ティアに集約（Common 灰／Rare 青／Epic 紫／Legend 金）し、オレンジ S.RARE・緑 UNCOMMON を統合。 |
| A6 | 中 | A-9 | もぐら出現・やられ変形 (SquashAnim) は実装されているが、スコア/コンボ UI は Opacity 0⇄1 の瞬間表示。出現フェード・スケールインが無い。 | playing_* | ComboText / HitText / RewardText にスケール 0.7→1.1→1.0 のパンチアニメを `Storyboard` で付ける。 |
| A7 | 低 | A-10 | タイトル `WHACK-A-MOLE CHALLENGE!!` はキャッチーだが既存 IP の一般名。識別性が弱い。 | title | 独自ネーム（例: `GACHA WHACK`, `MOLE MANIA` 等）を検討。現名維持なら、サブタイトル／ロゴアートで差別化。 |

### B. ゲームプレイ
| # | 優先度 | 基準 | 問題 | 提案 |
|---|--------|------|------|------|
| B1 | 中 | B-5 | 内部スコアを ×100 して COINS 表示する仕組みが隠されており、「タップで何点入るか」と「表示値」が乖離（+10 と表示して実際 1000 加算されたように見える）。 | もぐら/チェストの `+30`・`+100` 等のバッジ表記と、HUD の COINS 増分を一致させる（ゲーム内でも ×100 された値を直接加算表示）。 |
| B2 | 中 | B-5, B-9 | ゲームオーバー時のランクが `S` 始まりで最低でも S → 努力報酬感が薄い。チェスト MISS も実質減点ゼロで緊張感が弱い。 | 最低ランクを D/C 等に設定し、成長感を持たせる。チェスト MISS は小マイナス (-1 sec) 等で緊張を作る案も検討。 |
| B3 | 中 | B-3 | `MAX_MOLES_UP_START=2 → END=5` かつ表示時間 2.0→0.6s、スポーン 1.0→0.3s と**3 軸同時に最大へ振る**ため、終盤 10 秒が理不尽難度になりやすい。 | 難度曲線を 2 段階（前半: 時間短縮、後半: 同時数増）に分け、どちらかを先に上げる。 |
| B4 | 低 | B-8 | チェストは 20% 確率で置き換わる (line 518)。置き換え時点でもぐら本体は叩けない → 「タップした瞬間にチェスト化していて報酬ガチャが確定する」演出は意図的だが、ガチャ依存が強すぎると実力感が下がる。 | チェスト確率を Constants 化 (`CHEST_SPAWN_CHANCE`)し、難度進行で 10→25% 等調整可能に。 |

### C. UX・機能
| # | 優先度 | 基準 | 問題 | 提案 |
|---|--------|------|------|------|
| C1 | 高 | C-3 | **一時停止／タイトルへ戻る導線が存在しない**。Focus モード中は emotes/exit も無効化 (line 267-270) しているため、プレイ中の中断手段がシステム戻るのみ。 | 画面右下に Pause ボタン追加、または長押し／ダブルタップで一時停止（半透明 PAUSE オーバーレイ）。 |
| C2 | 中 | C-2 | タイトルで「どこを何タップすれば始まるか」がビジュアル示唆されていない（PLAY NOW ボタンが実はどこタップでも開始扱い）。 | PLAY NOW ボタンに `pulse` アニメを付ける＋指アイコン／矢印を追加。 |
| C3 | 中 | C-9 | リザルト画面に共有／スクショ誘発演出がない（NEW RECORD バナーはあるが外部共有に繋がる要素がない）。 | `SHARE` ボタンでスコアをコピー or `Meta Horizon Studio` のスナップ機能に誘導。JACKPOT 時にキラキラ演出を強化。 |
| C4 | 低 | C-1 | カウントダウン中（3,2,1,GO!）はタップ無反応だが、その説明が無いため「画面が固まった？」と誤認する可能性。 | カウントダウン中は薄く `Get Ready!` テキストを併記。 |

### D. SE・BGM
| # | 優先度 | 基準 | 問題 | 対象シーン/イベント | 提案 |
|---|--------|------|------|---------------------|------|
| D1 | 高 | D-1 | **タイトル／リザルト画面に BGM が無い**。`WhackAMole.ts:411` で `playBGM()` がスタート時のみ呼ばれ、`gameOver()` で即停止 (line 420) → リザルト画面は scoreUp countup 終わった後は無音。 | タイトル用 BGM、リザルト用ジングル/ループを追加。最低限プレイ BGM をタイトルでも薄く流し、ゲーム開始で音量アップする構成でも可。 |
| D2 | 中 | D-7 | `audio/gameover.wav` と `AudioManager.playGameOver()` が実装されているのに、`WhackAMole.ts` から**一切呼ばれていない**（検索結果 0 件）。リザルト時は `playClear()` のみ。 | `gameOver()` 内で `GameAudio.playGameOver()` を呼ぶか、不要なら `gameover.wav` と関連コードを削除。 |
| D3 | 中 | D-4, E-2 | SE 音量 (0.1, 0.2, 0.3, 0.4, 0.5) が `AudioManager.ts` 内にマジックナンバーで散在。BGM 0.1 固定、fever/clear 0.4 など、プレイ中の一斉発火時にバランス検証が困難。 | `AudioManagerConstants.ts` を新設して `BGM_VOLUME`, `HIT_VOLUME`, `APPEAR_VOLUME` 等を集約。 |
| D4 | 低 | D-9 | `playCombo` のピッチは `1.0 + (count-3)*0.05` で `Math.min(2.0)` まで上昇するが、クールダウン制御無し。3 連タップで連続発火し耳に刺さる可能性。 | コンボ SE に 0.1 秒クールダウンを設ける、または Every N コンボ毎に発火。 |
| D5 | 低 | D-3 | フィーバー中のみ BGM ピッチ 1.2 倍、終了で 1.0 に戻す。フィーバー開始 SE (`fever.wav`) は鳴るが、フィーバー終了時に音的なフィードバックが無い。 | フィーバー終了 SE（短めのダウン音）を追加、もしくは BGM ピッチが戻る 0.3 秒クロスフェードで変化を自然に。 |

### E. コード品質
| # | 優先度 | 基準 | 問題 | 提案 |
|---|--------|------|------|------|
| E1 | 中 | E-3 | ゲーム状態が `isPlaying` / `isGameOver` / `isTitleShowing` / `isCountingDown` / `isScoreCountingUp` の 5 ブール (WhackAMole.ts:197-224) で管理され、同時成立不可な組み合わせがあるのに型で表現されていない。 | `type GameState = 'title' \| 'countdown' \| 'playing' \| 'scoreCountup' \| 'gameOver'` の union 型＋ getter (`this.viewModel.gameFieldVisible = state === 'playing'` 等) で一元化。 |
| E2 | 低 | E-2 | `WhackAMole.ts` 内に残るマジックナンバー: `setTimeout(..., 1000)` (L270)、`this.moles[pick].upTimer = randomRange(upDuration * 0.8, upDuration * 1.2)` (L517)、`Math.random() < 0.20` (チェスト出現, L518)、`this.hitTextTimer = 0.8` (L583)、`this.rewardTimer = 1.2` (L628) 等。 | `FOCUS_INTERACTION_DELAY_MS`, `MOLE_UP_JITTER_RATIO`, `CHEST_SPAWN_CHANCE`, `HIT_TEXT_DURATION`, `REWARD_TEXT_DURATION` を `WhackAMoleConstants.ts` に追加。 |
| E3 | 低 | E-6 | `AudioManager.ts:199` の `playGameOver()` および `gameoverComp` フィールドが到達不能（呼び出し元なし）。 | `WhackAMole.gameOver()` で呼ぶか、コンポーネントごと削除。 |
| E4 | 低 | E-2 | `spawnBurst()` のパーティクル初期値 `speed = 100 + Math.random() * 160`、`vY -= 80` などがリテラル固定。 | `PARTICLE_SPEED_MIN/MAX`、`PARTICLE_UP_BIAS` を Constants 化。 |
| E5 | 低 | E-7 | Audio 関連のエラーハンドリングが `try {...} catch (e) { /* noop */ }` で埋められ、本番デバッグ時に SoundComponent 設定ミスを検知不能。 | 開発ビルド向けに `console.warn(e)` を残すデバッグフラグを設ける。 |

---

## スナッカブル品質サマリ
| 観点 | 達成度 | 根拠 |
|------|--------|------|
| 品質 (Quality) | ◯ | A カテゴリ 7/10（A-1/A-4 色数一貫性弱、A-8 キーアート無、A-9 UI遷移弱、B-3 難度同時振り、D-1 BGM欠落）、B は入力応答 (B-2/B-6) 良好、E-1 状態管理にブール乱立 |
| 粘着性・継続 | ◯ | B-1/B-4 即時理解 ◯、B-7 1タップリスタート ◯、B-9 30s 短尺 ◯、B-5 報酬納得感△（スコア×100の乖離）、C-1 チュートリアル不要 ◯、C-9 共有導線 × |
| その他 (Native/キーアート/名前) | △ | C-8 Mobile Native + portrait 390x844 ◯、A-10 名称キャッチー ◯、**A-8 キーアートが皆無** — ストア適性低い |

---

## 特に効果が大きい改善 TOP 3

1. **A1 タイトルにもぐらキーアートを追加（A-8）** — `image/mole_*.png` が既にあるのでタイトル上に 3x3 や巨大もぐらを組むだけで「サムネイル 1 枚」が成立し、ストア／共有の入り口が劇的に良化する。現状は完全テキストバナーで、キーアート要件に対して唯一の構造的欠陥。
2. **D1 タイトル／リザルト BGM 追加（D-1）** — BGM が実際に鳴るのはプレイ中の 30 秒だけで、前後が無音になる「間抜け時間」が体験のテンポを崩す。`bgm.wav` をタイトルで小音量ループ＋リザルトで勝利ジングル（`clear.wav` ループ化でも可）に差すだけで没入感が大幅アップ。
3. **C1 Pause／Back ボタン追加（C-3）** — プレイ中は FocusedInteraction で exit を無効化しているため、一度入ると 30 秒強制プレイ。これが Mobile Native の品質期待（離脱容易性）に反する。右下小さな Pause ボタンで中断＋ `PAUSED` オーバーレイ＋再開を実装するだけで UX 品質の欠陥を解消。

---

## ステータス
| # | 提案 | 状態 |
|---|------|------|
| A1 | タイトルキーアート追加 | 完了 (kv.png 配置) |
| A2 | タイトル/リザルトのトーン整合 | 完了 (リザルト背景を草原+暗幕へ変更) |
| A3 | 中央テキスト重なり解消 | 完了 (COMBO→HUD直下/HURRY→下部固定/HitText→穴斜め上) |
| A4 | HUD 階層整理（TIME 強調） | 完了 (TIME 40px+赤フチ太枠/LV 16px に縮小) |
| A5 | レアリティ色 4 ティア集約 | 完了 (UNCOMMON緑→Common灰、S.RAREオレンジ→Epic紫に統合) |
| A6 | Combo/Hit/Reward パンチアニメ | 次回 (NoesisGUI が Border.TargetUpdated 非対応のため再実装必要) |
| A7 | タイトル名差別化 | 見送り (Ad-game 名称として一般名を維持) |
| B1 | COINS 表記と実スコア整合 | 完了 (もぐらバッジ +1,000 統一・チェスト報酬は toCoins() で計算) |
| B2 | 最低ランクを D/C に | 完了 (D/C/B/A/S/SS+/SSS/SSS+ の 8 段階) |
| B3 | 難度曲線の分離 | 完了 (前半 50% で tempo・後半 50% で density を上昇) |
| B4 | チェスト確率 Constants 化 | 完了 (CHEST_SPAWN_CHANCE_START/END で時間進行) |
| C1 | Pause ボタン追加 | 完了 (右下 Pause ボタン + PAUSED オーバーレイ + RESUME/TITLE) |
| C2 | PLAY NOW ボタンの pulse 示唆 | 完了 (PlayButtonOpacity 点滅) |
| C3 | リザルトの共有／シェア誘発 | 完了 (リザルトに SCREENSHOT & SHARE! バッジ追加) |
| C4 | カウントダウン中の案内テキスト | 完了 (カウントダウン中に GET READY! を併記) |
| D1 | タイトル/リザルト BGM | 完了 (タイトル/プレイ/リザルトで音量を切り替え継続再生) |
| D2 | gameover.wav 使用 or 削除 | 完了 (gameOver() で playGameOver() 呼び出し) |
| D3 | 音量マジックナンバー集約 | 完了 (AudioManager.ts 上部に BGM/SE 音量定数を集約) |
| D4 | コンボ SE クールダウン | 完了 (AudioManager.playCombo に 0.1s クールダウン) |
| D5 | フィーバー終了 SE | 完了 (bomb をピッチ 0.6 で playFeverEnd 流用) |
| E1 | GameState union 型化 | 完了 (5 ブール → gameState: GameState の union 型へ) |
| E2 | マジックナンバー Constants 化 | 完了 (FOCUS_INTERACTION_DELAY_MS / HIT_TEXT_DURATION 等を Constants 化) |
| E3 | 未使用 playGameOver 整理 | 完了 (D2 で利用するため残置) |
| E4 | パーティクル定数化 | 完了 (PARTICLE_SPEED_MIN/MAX/UP_BIAS/LIFE_MIN/MAX を Constants 化) |
| E5 | 音声エラーの開発ログ化 | 完了 (AUDIO_DEBUG フラグ + audioWarn() ヘルパ追加) |
