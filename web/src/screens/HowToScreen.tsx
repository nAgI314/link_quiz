interface HowToScreenProps {
  onBack: () => void;
}

export function HowToScreen({ onBack }: HowToScreenProps) {
  return (
    <div className="content-screen howto-screen">
      <div className="page-head">
        <div>
          <p className="eyebrow">HOW TO PLAY</p>
          <h1>遊び方</h1>
        </div>
        <button type="button" className="button ghost" onClick={onBack}>
          戻る
        </button>
      </div>

      <section className="panel">
        <h2>基本ルール</h2>
        <p>
          画面中央にURLが表示されます。安全だと思ったらURLそのものをタップして「開く」、
          危ないと思ったら左下の「危ない！」を押します。
        </p>
        <div className="rule-grid">
          <article className="rule-card">
            <span className="rule-number">01</span>
            <h3>正解すると次の問題へ</h3>
            <p>
              正解すると加点され、すぐに次のURLが出題されます。解説はありません。
            </p>
          </article>
          <article className="rule-card">
            <span className="rule-number">02</span>
            <h3>1問間違えると終了</h3>
            <p>
              危険なURLを開く、または安全なURLを「危ない！」と判定するとゲームオーバーです。
            </p>
          </article>
          <article className="rule-card">
            <span className="rule-number">03</span>
            <h3>時間はだんだん短く</h3>
            <p>
              正解するごとに制限時間が短くなります。残り時間が少なくなると警告音が鳴ります。
            </p>
          </article>
        </div>
      </section>

      <section className="panel">
        <h2>判定のポイント</h2>
        <ul className="check-list">
          <li>ドメインの綴りが1文字だけ違わないか</li>
          <li>見た目が似た別の文字（キリル文字など）が混ざっていないか</li>
          <li>公式ドメインの後ろに別のドメインが続いていないか</li>
          <li>「@」より後ろの実際の接続先が公式ドメインか</li>
          <li>「https://」の綴りや全角文字・空白が混ざっていないか</li>
        </ul>
      </section>

      <section className="panel">
        <h2>難易度と制限時間</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>難易度</th>
                <th>初回</th>
                <th>正解ごとの短縮</th>
                <th>下限</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th>初級</th>
                <td>10.0秒</td>
                <td>-0.2秒</td>
                <td>3.0秒</td>
              </tr>
              <tr>
                <th>中級</th>
                <td>8.0秒</td>
                <td>-0.25秒</td>
                <td>3.0秒</td>
              </tr>
              <tr>
                <th>上級</th>
                <td>6.0秒</td>
                <td>-0.3秒</td>
                <td>3.0秒</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="muted">
          スコアは「100点 + 残り時間×10点」で計算されます。残り4.3秒なら143点です。
        </p>
      </section>

      <section className="panel">
        <h2>操作方法</h2>
        <div className="shortcut-grid">
          <div>
            <kbd>Enter</kbd>
            <span>開く</span>
          </div>
          <div>
            <kbd>Space</kbd>
            <span>危ない！</span>
          </div>
          <div>
            <kbd>Esc</kbd>
            <span>一時停止</span>
          </div>
        </div>
        <p className="muted">
          スマートフォンでは、URLカードのタップが「開く」、左下のボタンが「危ない！」です。
        </p>
      </section>

      <div className="page-actions">
        <button type="button" className="button primary" onClick={onBack}>
          タイトルへ戻る
        </button>
      </div>
    </div>
  );
}
