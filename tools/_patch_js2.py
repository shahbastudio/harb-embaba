b = open('src/scenes/boot.js', encoding='utf-8').read()

# a warm sun wash texture for the world
if "sunWash" not in b:
    b = b.replace("""    // small generated bits""",
"""    // warm sunlight falling across the street from the left
    Art.canvas(this, 'sunWash', GAME_W, GAME_H, (ctx, W, H) => {
      const g = ctx.createRadialGradient(W * 0.16, H * 0.30, 40, W * 0.16, H * 0.30, W * 0.95);
      g.addColorStop(0, 'rgba(255,214,150,0.42)');
      g.addColorStop(0.40, 'rgba(255,176,108,0.10)');
      g.addColorStop(1, 'rgba(255,150,80,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      const v = ctx.createLinearGradient(0, H * 0.55, 0, H);
      v.addColorStop(0, 'rgba(60,30,10,0)');
      v.addColorStop(1, 'rgba(40,20,8,0.22)');
      ctx.fillStyle = v;
      ctx.fillRect(0, 0, W, H);
    });

    // small generated bits""")
open('src/scenes/boot.js', 'w', encoding='utf-8').write(b)

g = open('src/scenes/game.js', encoding='utf-8').read()
g = g.replace("jet:    { sheet: 'v_jet', scale: 2.0, hp: 2, score: 130, speed: 420, air: true }",
              "jet:    { sheet: 'v_jet', scale: 1.7, hp: 2, score: 130, speed: 420, air: true }")
g = g.replace("this.physics.add.image(e.x, e.y + 20, 'v_bomb', 0).setScale(1.6).setDepth(11);",
              "this.physics.add.image(e.x, e.y + 20, 'v_bomb', 0).setScale(0.5).setDepth(11);")
g = g.replace("this.physics.add.image(b.x + rand(-90, 90), b.y + 90, 'v_bomb', 0).setScale(1.8).setDepth(11);",
              "this.physics.add.image(b.x + rand(-90, 90), b.y + 90, 'v_bomb', 0).setScale(0.56).setDepth(11);")
open('src/scenes/game.js', 'w', encoding='utf-8').write(g)
print('ok')
