export function initDoodleJump({ stage, setStats, setStatus, setHistory }) {
  const canvas = document.createElement("canvas");
  canvas.id = "game-canvas";
  const ctx = canvas.getContext("2d");
  
  const wrapper = document.createElement("div");
  wrapper.className = "canvas-wrapper";
  wrapper.appendChild(canvas);
  stage.appendChild(wrapper);

  // ゲーム設定
  const config = {
    width: 400,
    height: 600,
    gravity: 0.5,
    jumpPower: -12,
    moveSpeed: 4,
    platformWidth: 60,
    platformHeight: 15,
    platformSpacing: 120,
    initialPlatforms: 10,
    goalHeight: 100, // ゴール高度（メートル）
  };

  // キャンバスサイズ設定
  const resizeCanvas = () => {
    const rect = wrapper.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;
    config.width = canvas.width;
    config.height = canvas.height;
  };
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  // ゲーム状態
  let gameState = "start"; // start, playing, gameover, cleared
  let score = 0;
  let highestY = 0; // 最高到達高度（メートル）
  let cameraY = 0;
  let initialPlayerY = 0; // プレイヤーの初期Y座標を保存
  let totalCameraMovement = 0; // カメラの累積移動量（上方向が正）

  // プレイヤー
  const player = {
    x: config.width / 2,
    y: config.height - 100,
    width: 30,
    height: 30,
    velocityX: 0,
    velocityY: 0,
    onGround: false,
  };

  // プラットフォーム
  const platforms = [];

  // プラットフォーム生成
  const generatePlatforms = () => {
    platforms.length = 0;
    const initialPlayerY = config.height - 100;
    const goalY = initialPlayerY - (config.goalHeight * 10);
    
    // #region agent log
    fetch('http://127.0.0.1:7245/ingest/d8eea87e-a68b-4a78-b471-85d80c615e4a',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'doodleJump.js:62',message:'generatePlatforms start',data:{initialPlayerY,goalY,goalHeight:config.goalHeight,height:config.height},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
    // #endregion
    
    // プレイヤーの開始位置の下に必ずプラットフォームを配置
    // プレイヤーの足元の位置を計算（プレイヤーのY座標 + プレイヤーの高さ）
    const playerFootY = initialPlayerY + player.height;
    // 最初のプラットフォームをプレイヤーの下に配置（少し下に配置）
    const firstPlatformY = config.height - 50; // プレイヤーより下に配置
    platforms.push({
      x: config.width / 2 - config.platformWidth / 2,
      y: firstPlatformY,
      width: config.platformWidth,
      height: config.platformHeight,
    });
    
    // ゴールまでの距離を計算
    const distanceToGoal = initialPlayerY - goalY;
    // 適切な間隔でプラットフォームを生成（platformSpacingごと）
    const totalPlatforms = Math.ceil(distanceToGoal / config.platformSpacing);
    
    // #region agent log
    fetch('http://127.0.0.1:7245/ingest/d8eea87e-a68b-4a78-b471-85d80c615e4a',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'doodleJump.js:79',message:'platform generation params',data:{distanceToGoal,totalPlatforms,firstPlatformY,goalY},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})}).catch(()=>{});
    // #endregion
    
    // 各プラットフォームのY座標を計算（適切な間隔で）
    // 最初のプラットフォームは既に配置済みなので、i=1から開始
    for (let i = 1; i <= totalPlatforms; i++) {
      const y = firstPlatformY - i * config.platformSpacing;
      
      // ゴールより下のプラットフォームは生成しない
      if (y < goalY) {
        continue;
      }
      
      // Y座標から高度を計算（10ピクセル = 1メートル）
      // 初期位置を0mとして、上に移動するほど高度が増える
      const heightMeters = (initialPlayerY - y) / 10;
      
      // #region agent log
      if (heightMeters >= 64 && heightMeters <= 92) {
        fetch('http://127.0.0.1:7245/ingest/d8eea87e-a68b-4a78-b471-85d80c615e4a',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'doodleJump.js:95',message:'64-92m platform check',data:{i,y,heightMeters,goalY,goalYPlus50:goalY+50,condition:y<=goalY+50},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
      }
      // #endregion
      
      let x;
      
      // ゴール位置のプラットフォーム
      if (Math.abs(y - goalY) < 5) {
        x = config.width / 2 - config.platformWidth / 2;
        platforms.push({
          x: x,
          y: y,
          width: config.platformWidth * 1.5, // ゴールプラットフォームは少し大きめ
          height: config.platformHeight,
        });
        continue;
      }
      
      // 前のプラットフォームを取得
      const prevPlatform = platforms[platforms.length - 1];
      const maxJumpDistance = 80; // ジャンプで到達可能な最大距離
      const minX = Math.max(0, prevPlatform.x - maxJumpDistance);
      const maxX = Math.min(config.width - config.platformWidth, prevPlatform.x + maxJumpDistance);
      
      // ゴール付近（95m以降、約50ピクセル以内）のプラットフォームのみ中央付近に配置
      // 64mから92mまでは通常のアルゴリズムを使用（y > goalY + 50の場合）
      const isNearGoal = y <= goalY + 50;
      
      // #region agent log
      if (heightMeters >= 64 && heightMeters <= 92) {
        fetch('http://127.0.0.1:7245/ingest/d8eea87e-a68b-4a78-b471-85d80c615e4a',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'doodleJump.js:118',message:'platform placement decision',data:{heightMeters,y,goalY,goalYPlus50:goalY+50,isNearGoal,prevPlatformX:prevPlatform.x,minX,maxX,range:maxX-minX,canvasWidth:config.width},timestamp:Date.now(),sessionId:'debug-session',runId:'run2',hypothesisId:'F'})}).catch(()=>{});
      }
      // #endregion
      
      if (isNearGoal) {
        // 95m以降のプラットフォームのみ中央付近に配置
        x = config.width / 2 - config.platformWidth / 2 + (Math.random() - 0.5) * 40;
      } 
      // 通常のプラットフォーム：前のプラットフォームから到達可能な範囲内に配置
      else {
        // 確実に到達可能な位置に配置（ランダム性を増やす）
        const randomOffset = (Math.random() - 0.5) * (maxX - minX);
        x = Math.max(minX, Math.min(maxX, prevPlatform.x + randomOffset));
        
        // #region agent log
        if (heightMeters >= 64 && heightMeters <= 92) {
          fetch('http://127.0.0.1:7245/ingest/d8eea87e-a68b-4a78-b471-85d80c615e4a',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'doodleJump.js:125',message:'x calculation details',data:{heightMeters,randomOffset,calculatedX:x,prevPlatformX:prevPlatform.x,minX,maxX},timestamp:Date.now(),sessionId:'debug-session',runId:'run2',hypothesisId:'G'})}).catch(()=>{});
        }
        // #endregion
      }
      
      // #region agent log
      if (heightMeters >= 64 && heightMeters <= 92) {
        fetch('http://127.0.0.1:7245/ingest/d8eea87e-a68b-4a78-b471-85d80c615e4a',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'doodleJump.js:130',message:'platform created',data:{heightMeters,x,y,isNearGoal},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'E'})}).catch(()=>{});
      }
      // #endregion
      
      platforms.push({
        x: x,
        y: y,
        width: config.platformWidth,
        height: config.platformHeight,
      });
    }
  };

  // 新しいプラットフォームを追加
  const addPlatform = () => {
    const highestPlatform = platforms.reduce((highest, p) => 
      p.y < highest ? p.y : highest, Infinity
    );
    // ゴール高度までのプラットフォームのみ生成
    const initialPlayerY = config.height - 100;
    const goalY = initialPlayerY - (config.goalHeight * 10); // ゴールのY座標
    
    // ゴールまでのプラットフォームを適切な間隔で生成
    // highestPlatformがgoalYより上（小さい値）にある場合、まだプラットフォームを追加できる
    if (highestPlatform > goalY + config.platformSpacing && 
        highestPlatform > cameraY - config.height) {
      
      // 新しいプラットフォームのY座標（適切な間隔で）
      const newY = highestPlatform - config.platformSpacing;
      
      // ゴールより下の場合は生成しない
      if (newY < goalY) {
        return;
      }
      
      // 既に同じ位置にプラットフォームがないか確認（間隔チェック）
      const hasPlatform = platforms.some(p => Math.abs(p.y - newY) < config.platformSpacing * 0.5);
      if (hasPlatform) {
        return; // 既に近くにプラットフォームがある場合は追加しない
      }
      
      // 前のプラットフォームから到達可能な範囲内に配置
      const prevPlatform = platforms[platforms.length - 1];
      let x;
      
      // ゴール位置のプラットフォーム
      if (Math.abs(newY - goalY) < 5) {
        x = config.width / 2 - config.platformWidth / 2;
        platforms.push({
          x: x,
          y: newY,
          width: config.platformWidth * 1.5,
          height: config.platformHeight,
        });
        return;
      }
      
      const maxJumpDistance = 80;
      const minX = Math.max(0, prevPlatform.x - maxJumpDistance);
      const maxX = Math.min(config.width - config.platformWidth, prevPlatform.x + maxJumpDistance);
      
      // Y座標から高度を計算
      const heightMeters = (initialPlayerY - newY) / 10;
      const isNearGoal = newY <= goalY + 50;
      
      // #region agent log
      if (heightMeters >= 64 && heightMeters <= 92) {
        fetch('http://127.0.0.1:7245/ingest/d8eea87e-a68b-4a78-b471-85d80c615e4a',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'doodleJump.js:195',message:'addPlatform 64-92m check',data:{heightMeters,newY,goalY,goalYPlus50:goalY+50,isNearGoal,prevPlatformX:prevPlatform.x},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'F'})}).catch(()=>{});
      }
      // #endregion
      
      // ゴール付近（95m以降、約50ピクセル以内）のプラットフォームのみ中央付近に配置
      // 64mから92mまでは通常のアルゴリズムを使用（newY > goalY + 50の場合）
      if (isNearGoal) {
        // 95m以降のプラットフォームのみ中央付近に配置
        x = config.width / 2 - config.platformWidth / 2 + (Math.random() - 0.5) * 40;
      }
      // 通常のプラットフォーム：前のプラットフォームから到達可能な範囲内に配置
      else {
        // ランダム性を増やして、プラットフォームが中央に集約されないようにする
        const randomOffset = (Math.random() - 0.5) * (maxX - minX);
        x = Math.max(minX, Math.min(maxX, prevPlatform.x + randomOffset));
        
        // #region agent log
        if (heightMeters >= 64 && heightMeters <= 92) {
          fetch('http://127.0.0.1:7245/ingest/d8eea87e-a68b-4a78-b471-85d80c615e4a',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'doodleJump.js:220',message:'addPlatform x calculation',data:{heightMeters,randomOffset,calculatedX:x,prevPlatformX:prevPlatform.x,minX,maxX},timestamp:Date.now(),sessionId:'debug-session',runId:'run2',hypothesisId:'H'})}).catch(()=>{});
        }
        // #endregion
      }
      
      // #region agent log
      if (heightMeters >= 64 && heightMeters <= 92) {
        fetch('http://127.0.0.1:7245/ingest/d8eea87e-a68b-4a78-b471-85d80c615e4a',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'doodleJump.js:210',message:'addPlatform platform created',data:{heightMeters,x,newY,isNearGoal},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'G'})}).catch(()=>{});
      }
      // #endregion
      
      platforms.push({
        x: x,
        y: newY,
        width: config.platformWidth,
        height: config.platformHeight,
      });
    }
    
    // ゴールプラットフォームが存在しない場合は追加
    const hasGoalPlatform = platforms.some(p => Math.abs(p.y - goalY) < 5);
    if (!hasGoalPlatform && cameraY <= goalY + config.height) {
      platforms.push({
        x: config.width / 2 - config.platformWidth / 2,
        y: goalY,
        width: config.platformWidth * 1.5,
        height: config.platformHeight,
      });
    }
  };

  // キー入力
  const keys = {};
  window.addEventListener("keydown", (e) => {
    // スペースキーでページがスクロールしないようにする
    if (e.key === " ") {
      e.preventDefault();
    }
    keys[e.key] = true;
    if (e.key === " " && gameState === "start") {
      startGame();
    }
  });
  window.addEventListener("keyup", (e) => {
    keys[e.key] = false;
  });

  // ゲーム開始
  const startGame = () => {
    gameState = "playing";
    player.x = config.width / 2;
    player.y = config.height - 100;
    player.velocityX = 0;
    player.velocityY = 0;
    score = 0;
    highestY = 0; // 初期高度は0m
    cameraY = 0;
    totalCameraMovement = 0; // カメラの累積移動量をリセット
    initialPlayerY = config.height - 100; // 初期位置を保存
    generatePlatforms();
    setStatus("ゲーム中");
    setHistory([]);
  };

  // ゲームクリア
  const gameClear = () => {
    gameState = "cleared";
    setStatus("ゴール到達！");
    setHistory([
      { label: "クリアタイム", value: `${Math.floor(score / 10)}秒`, tone: "tone-success" },
      { label: "到達高度", value: `${Math.floor(highestY)}m`, tone: "tone-success" },
    ]);
  };

  // ゲームオーバー
  const gameOver = () => {
    gameState = "gameover";
    setStatus("ゲームオーバー");
    setHistory([
      { label: "最終スコア", value: score, tone: "tone-bright" },
      { label: "最高到達高度", value: `${Math.floor(highestY)}m`, tone: "tone-warn" },
      { label: "ゴールまで", value: `${Math.max(0, Math.floor(config.goalHeight - highestY))}m`, tone: "tone-warn" },
    ]);
  };

  // リスタート
  const restart = () => {
    startGame();
  };

  // 更新処理
  const update = () => {
    if (gameState !== "playing") return;

    // プレイヤーの移動
    if (keys["ArrowLeft"] || keys["a"] || keys["A"]) {
      player.velocityX = -config.moveSpeed;
    } else if (keys["ArrowRight"] || keys["d"] || keys["D"]) {
      player.velocityX = config.moveSpeed;
    } else {
      player.velocityX *= 0.9; // 摩擦
    }

    // 画面端でループ
    player.x += player.velocityX;
    if (player.x < 0) {
      player.x = config.width;
    } else if (player.x > config.width) {
      player.x = 0;
    }

    // 重力とジャンプ
    player.velocityY += config.gravity;
    player.y += player.velocityY;
    player.onGround = false;

    // ゴールラインの位置を計算（衝突判定の前に計算）
    const initialPlayerY = config.height - 100;
    const goalY = initialPlayerY - (config.goalHeight * 10);
    
    // プラットフォームとの衝突判定
    for (const platform of platforms) {
      if (
        player.x < platform.x + platform.width &&
        player.x + player.width > platform.x &&
        player.y + player.height < platform.y + platform.height &&
        player.y + player.height + player.velocityY >= platform.y &&
        player.velocityY > 0
      ) {
        // ゴールプラットフォームに着地したかどうかを判定
        // ゴールプラットフォームは goalY の位置にある
        if (Math.abs(platform.y - goalY) < 5 && gameState === "playing") {
          // ゴールプラットフォームに着地したらクリア
          gameClear();
          break;
        }
        
        player.y = platform.y - player.height;
        player.velocityY = config.jumpPower;
        player.onGround = true;
        break;
      }
    }

    // カメラ追従（プレイヤーが上に移動したとき）
    if (player.y < cameraY + config.height * 0.3) {
      const diff = (cameraY + config.height * 0.3) - player.y;
      cameraY -= diff;
      totalCameraMovement += diff; // カメラの累積移動量を更新
      player.y += diff;
      platforms.forEach((p) => (p.y += diff));
    }

    // スコア更新（初期位置を0m基準とする）
    // カメラの累積移動量から高度を計算
    // カメラが上に移動するほど（totalCameraMovementが大きくなるほど）、高度が増える
    // 10ピクセル = 1メートル
    const currentHeight = Math.max(0, totalCameraMovement / 10);
    if (currentHeight > highestY) {
      highestY = currentHeight;
      score = Math.floor(highestY);
    }

    // ゴール到達判定（プレイヤーが実際にゴールラインに到達したかどうか）
    // プレイヤーの実際の位置（カメラの影響を考慮）
    // カメラが上に移動すると、プレイヤーのY座標も調整されるので、
    // 実際の位置は initialPlayerY - totalCameraMovement で計算できる
    const actualPlayerY = initialPlayerY - totalCameraMovement;
    
    // プレイヤーがゴールライン（goalY）に到達または通過したらクリア
    // ただし、ゴールプラットフォームに着地した場合は衝突判定で処理される
    if (actualPlayerY <= goalY && gameState === "playing") {
      gameClear();
    }

    // 新しいプラットフォーム追加
    if (gameState === "playing") {
      addPlatform();
    }

    // 画面外のプラットフォームを削除
    platforms.forEach((p, i) => {
      if (p.y > cameraY + config.height + 100) {
        platforms.splice(i, 1);
      }
    });

    // ゲームオーバー判定
    if (player.y > cameraY + config.height + 50) {
      gameOver();
    }

    // 統計更新（現在の高度を常に表示）
    const remaining = Math.max(0, Math.floor(config.goalHeight - currentHeight));
    const progress = Math.min(100, Math.floor((currentHeight / config.goalHeight) * 100));
    setStats([
      { label: "スコア", value: score },
      { label: "高度", value: `${Math.floor(currentHeight)}m` },
      { label: "ゴールまで", value: `${remaining}m` },
      { label: "進捗", value: `${progress}%` },
    ]);
  };

  // 描画処理
  const draw = () => {
    // 背景クリア
    ctx.fillStyle = "#0a1628";
    ctx.fillRect(0, 0, config.width, config.height);

    // 背景グラデーション
    const gradient = ctx.createLinearGradient(0, 0, 0, config.height);
    gradient.addColorStop(0, "rgba(14, 165, 233, 0.1)");
    gradient.addColorStop(1, "rgba(59, 130, 246, 0.05)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, config.width, config.height);

    // カメラ変換
    ctx.save();
    ctx.translate(0, -cameraY);

    // ゴールライン描画（初期位置から100m上 = 1000ピクセル上）
    const initialPlayerY = config.height - 100;
    const goalY = initialPlayerY - (config.goalHeight * 10);
    if (goalY > cameraY - 50 && goalY < cameraY + config.height + 50) {
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 5]);
      ctx.beginPath();
      ctx.moveTo(0, goalY);
      ctx.lineTo(config.width, goalY);
      ctx.stroke();
      ctx.setLineDash([]);
      
      // ゴールテキスト
      ctx.fillStyle = "#fbbf24";
      ctx.font = "bold 16px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("GOAL 100m", config.width / 2, goalY - 10);
    }

    // プラットフォーム描画
    ctx.fillStyle = "#34d399";
    platforms.forEach((platform) => {
      if (
        platform.y > cameraY - 50 &&
        platform.y < cameraY + config.height + 50
      ) {
        ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
        // プラットフォームのハイライト
        ctx.fillStyle = "#6ee7b7";
        ctx.fillRect(
          platform.x,
          platform.y,
          platform.width,
          platform.height * 0.3
        );
        ctx.fillStyle = "#34d399";
      }
    });

    // プレイヤー描画
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(player.x, player.y, player.width, player.height);
    // プレイヤーの目
    ctx.fillStyle = "#000";
    ctx.fillRect(player.x + 8, player.y + 8, 4, 4);
    ctx.fillRect(player.x + 18, player.y + 8, 4, 4);

    ctx.restore();

    // 左上に残り距離を表示（ゲーム中のみ）
    if (gameState === "playing") {
      // 現在の高度を計算
      const currentHeight = Math.max(0, totalCameraMovement / 10);
      const remaining = Math.max(0, Math.floor(config.goalHeight - currentHeight));
      const currentHeightDisplay = Math.floor(currentHeight);
      
      // 背景
      ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
      ctx.fillRect(10, 10, 150, 50);
      
      // テキスト
      ctx.fillStyle = "#fff";
      ctx.font = "bold 18px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`残り ${remaining}m`, 20, 35);
      
      ctx.font = "14px sans-serif";
      ctx.fillStyle = "#cbd5f5";
      ctx.fillText(`${currentHeightDisplay}m / ${config.goalHeight}m`, 20, 52);
    }

    // 進捗バー描画（ゲーム中のみ）
    if (gameState === "playing") {
      // 現在の高度を計算
      const currentHeight = Math.max(0, totalCameraMovement / 10);
      const progress = Math.min(100, (currentHeight / config.goalHeight) * 100);
      const barWidth = config.width - 40;
      const barHeight = 8;
      const barX = 20;
      const barY = 70;
      
      // 背景
      ctx.fillStyle = "rgba(148, 163, 184, 0.3)";
      ctx.fillRect(barX, barY, barWidth, barHeight);
      
      // 進捗
      ctx.fillStyle = "#34d399";
      ctx.fillRect(barX, barY, (barWidth * progress) / 100, barHeight);
    }

    // UI描画
    if (gameState === "start") {
      ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
      ctx.fillRect(0, 0, config.width, config.height);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 32px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("ドゥードルジャンプ", config.width / 2, config.height / 2 - 40);
      ctx.font = "18px sans-serif";
      ctx.fillText("ゴール: 100m", config.width / 2, config.height / 2);
      ctx.fillText("スペースキーで開始", config.width / 2, config.height / 2 + 40);
    } else if (gameState === "cleared") {
      ctx.fillStyle = "rgba(0, 0, 0, 0.8)";
      ctx.fillRect(0, 0, config.width, config.height);
      ctx.fillStyle = "#34d399";
      ctx.font = "bold 36px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("ゴール到達！", config.width / 2, config.height / 2 - 60);
      ctx.fillStyle = "#fff";
      ctx.font = "20px sans-serif";
      ctx.fillText(`到達高度: ${Math.floor(highestY)}m`, config.width / 2, config.height / 2 - 20);
      ctx.fillText(`スコア: ${score}`, config.width / 2, config.height / 2 + 10);
      ctx.font = "16px sans-serif";
      ctx.fillText("スペースキーで再開", config.width / 2, config.height / 2 + 50);
    } else if (gameState === "gameover") {
      ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
      ctx.fillRect(0, 0, config.width, config.height);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 32px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("ゲームオーバー", config.width / 2, config.height / 2 - 40);
      ctx.font = "18px sans-serif";
      ctx.fillText(`スコア: ${score}`, config.width / 2, config.height / 2 + 20);
      ctx.fillText("スペースキーで再開", config.width / 2, config.height / 2 + 50);
    }
  };

  // ゲームループ
  const gameLoop = () => {
    update();
    draw();
    requestAnimationFrame(gameLoop);
  };

  // リスタートボタン処理
  window.addEventListener("keydown", (e) => {
    if (e.key === " ") {
      e.preventDefault(); // スペースキーでページがスクロールしないようにする
      if (gameState === "gameover" || gameState === "cleared") {
        restart();
      }
    }
  });

  // 初期化
  generatePlatforms();
  setStatus("スペースキーで開始 - ゴール: 100m");
  setStats([
    { label: "スコア", value: 0 },
    { label: "高度", value: "0m" },
    { label: "ゴールまで", value: "100m" },
    { label: "進捗", value: "0%" },
  ]);

  // ゲームループ開始
  gameLoop();
}

