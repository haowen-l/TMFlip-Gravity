# Tasklist: Audio System + Missing Gimmicks

## Phase 1: wav ファイルコピー

- [x] browser_whack_a_mole の Assets/Audio/ から mole1/audio/ へ全 wav をコピー
- [x] 自己レビュー: 15ファイル (14 SE + 1 BGM) が正しくコピーされたか確認

## Phase 2: 定数追加

- [x] WhackAMoleConstants.ts にオーディオ・ギミック関連定数を追加 (COUNTDOWN_STEP_DURATION, FEVER_COMBO_THRESHOLD, WARNING_TIME_THRESHOLD, SCORE_COUNTUP_DURATION, FEVER_COMBO_DECAY 等)
- [x] 自己レビュー: 定数の値と命名が既存パターンと整合しているか確認

## Phase 3: AudioManager 作成

- [x] scripts/AudioManager.ts — WhackAMoleAudioManager シングルトンクラスの骨格を作成 (プロパティ定義, getInstance, initialize)
- [x] scripts/AudioManager.ts — 子エンティティ名前マッチングロジックを実装 (initialize メソッド内)
- [x] scripts/AudioManager.ts — playSfx ヘルパーメソッドを実装 (NonSpatial, volume, pitch制御)
- [x] scripts/AudioManager.ts — BGM 制御メソッドを実装 (playBGM, stopBGM, setBGMPitch)
- [x] scripts/AudioManager.ts — 全 SE 再生メソッドを実装 (playHit, playAppear, playCombo 等)
- [x] scripts/AudioManager.ts — GameAudio 静的 API オブジェクトを export
- [x] scripts/AudioManager.ts — WhackAMoleAudioComponent (@component) を作成
- [x] 自己レビュー: import文, デコレータ, 型定義, SoundComponent API 使用が正しいか確認

## Phase 4: XAML 更新

- [x] WhackAMole.xaml — カウントダウン表示用 UI 要素を追加 (CountdownText, CountdownOp バインディング)
- [x] 自己レビュー: バインディング名が ViewModel と一致、既存要素を破壊していないか確認

## Phase 5: ViewModel 拡張

- [x] WhackAMole.ts — ViewModel に CountdownText, CountdownOp プロパティを追加
- [x] 自己レビュー: @property() デコレータが正しく付与されているか確認

## Phase 6: カウントダウンギミック

- [x] WhackAMole.ts — カウントダウン状態フィールドを追加 (isCountingDown, countdownTimer, countdownStep)
- [x] WhackAMole.ts — startCountdown() メソッドを実装
- [x] WhackAMole.ts — onUpdate 内にカウントダウン更新ロジックを追加
- [x] WhackAMole.ts — onTap のタイトルタップを startCountdown() に変更
- [x] 自己レビュー: Title → Countdown → Playing の状態遷移が正しいか確認

## Phase 7: ミス検知ギミック

- [x] WhackAMole.ts — updateMoles() 内にミス検知を追加 (upTimer切れ時に GameAudio.playMiss())
- [x] 自己レビュー: ヒットで引っ込む場合はミスにならないことを確認

## Phase 8: フィーバーモードギミック

- [x] WhackAMole.ts — isFever フィールドを追加、フィーバー突入/解除ロジックを実装
- [x] WhackAMole.ts — フィーバー中のコンボ減衰タイマー延長を実装
- [x] 自己レビュー: フィーバー突入・解除の条件が正しいか確認

## Phase 9: 警告サウンド・スコアカウントアップギミック

- [x] WhackAMole.ts — warningPlayed フラグ + 残り10秒で GameAudio.playWarning() を追加
- [x] WhackAMole.ts — スコアカウントアップ状態フィールドを追加 (isScoreCountingUp, displayScore, finalScore, scoreUpTimer)
- [x] WhackAMole.ts — gameOver() を変更してスコアカウントアップを開始
- [x] WhackAMole.ts — onUpdate 内にスコアカウントアップ更新ロジックを追加
- [x] 自己レビュー: カウントアップ完了後に clear.wav が鳴り、タップで再開できるか確認

## Phase 10: 全オーディオ呼び出しの接続

- [x] WhackAMole.ts — import GameAudio from AudioManager
- [x] WhackAMole.ts — カウントダウンに countdown/countdownGo SE を接続
- [x] WhackAMole.ts — ゲーム開始時に BGM 再生を接続
- [x] WhackAMole.ts — モグラ出現時に appear SE を接続
- [x] WhackAMole.ts — hitMole() に hit SE を接続
- [x] WhackAMole.ts — hitChest() に bonusHit/bomb SE を接続
- [x] WhackAMole.ts — コンボ3+に combo SE (ピッチ変化) を接続
- [x] WhackAMole.ts — フィーバー突入/解除に fever SE + BGM ピッチ変更を接続
- [x] WhackAMole.ts — タイトル/結果画面タップに button SE を接続
- [x] WhackAMole.ts — ゲーム終了時に BGM 停止 + clear SE を接続
- [x] 自己レビュー: requirements.md の全マッピングが実装されているか照合

## Phase 11: ドキュメント

- [x] Docs/AudioList.md を browser_whack_a_mole/docs/AudioList.md と同じ構成で作成
- [x] PROJECT_SUMMARY.md の「音声: 現在なし」を更新
- [x] 自己レビュー: AudioList.md の全エントリが実装と一致しているか確認

## Phase 12: 最終検証

- [x] 全ファイルの静的チェック (import, デコレータ, 型, 構文)
- [x] requirements.md の「維持すべき挙動」6項目を全て確認
