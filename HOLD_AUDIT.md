# P/與 保留理由の確認

Node 24 を使用。サイトのルートから次のコマンドを実行する。

    node --test audit.test.mjs
    node audit.mjs < /path/to/private-snapshot.json

入力は code（銘柄コードの文字列）と data（サイトに渡す会社データ）を持つオブジェクトの配列。
保存済みの同一時点のデータを使い、個票はコミットしない。Firestoreへの接続なし。
公開判定は本体の calculatePyo を共用する。出力は件数のみ。
primary は優先順の先頭1件、multiple は複数該当。primary の合計は held に一致する。
理由の抽出は現行の警告文に依存する。unknown が1件でも出たら監査を保留して対応表を確認する。
