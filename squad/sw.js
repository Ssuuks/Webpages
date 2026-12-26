/* 오프라인 캐시 — 게임 파일은 네트워크 우선(실패하면 캐시), 글꼴은 캐시 우선 */
const VERSION = 'squad-v2.149.3';
/* 게임이 불러오는 모든 파일 — tests/ar-product-rules/rules.mjs가 main.js의 import를 따라가며 빠진 것이 없는지 확인한다 */
const SHELL = [
  './assets/ui/results/result-victory-blank-v01.png',
  './assets/ui/results/result-defeat-blank-v01.png',
  './assets/ui/icons/icon-wallet-parts-v01.png',
  './assets/ui/icons/icon-status-star-v01.png',

  './assets/product-brand-art.generated.css',
  './assets/product-image-art.generated.js', './assets/product-image-art.generated.css',
  './assets/ux-r-art/ux-r-title-mungchi-v01.webp',
  './assets/town/story-prologue-awakening.webp',
  // Native HD3 base sprites and regional boss candidates, same offline paths.
  './assets/pix/bg3-native-roster.js',
  './assets/pix/bg3-line-pass.js',
  './assets/pix/native-actors/soldier-infantry-8x1.png',
  './assets/pix/native-actors/soldier-machine-gunner-8x1.png',
  './assets/pix/native-actors/soldier-marksman-8x1.png',
  './assets/pix/native-actors/soldier-flame-8x1.png',
  './assets/pix/native-actors/soldier-medic-8x1.png',
  './assets/pix/native-actors/soldier-rocket-8x1.png',
  './assets/pix/native-actors/vehicle-tank-8x1.png',
  './assets/pix/native-actors/vehicle-tractor-8x1.png',
  './assets/pix/native-actors/boss-mid-mid-coal-8x1.png',
  './assets/pix/native-actors/boss-mid-mid-conductor-8x1.png',
  './assets/pix/native-actors/boss-mid-mid-demolition-8x1.png',
  './assets/pix/native-actors/boss-mid-mid-lost-giant-8x1.png',
  './assets/pix/native-actors/boss-mid-mid-mycelium-8x1.png',
  './assets/pix/native-actors/boss-mid-mid-yeti-8x1.png',
  './assets/pix/native-actors/boss-named-city-8x1.png',
  './assets/pix/native-actors/boss-named-city-king-8x1.png',
  './assets/pix/native-actors/boss-named-desert-8x1.png',
  './assets/pix/native-actors/boss-named-desert-king-8x1.png',
  './assets/pix/native-actors/boss-named-forest-8x1.png',
  './assets/pix/native-actors/boss-named-forest-king-8x1.png',
  './assets/pix/native-actors/boss-named-lava-8x1.png',
  './assets/pix/native-actors/boss-named-lava-king-8x1.png',
  './assets/pix/native-actors/boss-named-park-8x1.png',
  './assets/pix/native-actors/boss-named-park-king-8x1.png',
  './assets/pix/native-actors/boss-named-snow-8x1.png',
  './assets/pix/native-actors/boss-named-snow-king-8x1.png',
  './assets/pix/native-actors/enemy-brute-8x1.png',
  './assets/pix/native-actors/enemy-grunt-8x1.png',
  './assets/pix/native-actors/enemy-grunt-walk-8x1.png',
  './assets/pix/native-actors/enemy-healer-8x1.png',
  './assets/pix/native-actors/enemy-ice-8x1.png',
  './assets/pix/native-actors/enemy-officer-8x1.png',
  './assets/pix/native-actors/enemy-runner-8x1.png',
  './assets/pix/native-actors/enemy-runner-walk-8x1.png',
  './assets/pix/native-actors/enemy-shield-8x1.png',
  './assets/pix/native-actors/enemy-spit-8x1.png',
  './assets/pix/native-actors/enemy-bomb-8x1.png',
  './assets/pix/native-actors/enemy-cannon-8x1.png',
  './assets/pix/native-actors/enemy-cart-8x1.png',
  './assets/pix/native-actors/enemy-firez-8x1.png',
  './assets/pix/native-actors/enemy-leap-8x1.png',
  './assets/pix/native-actors/enemy-mole-8x1.png',
  './assets/pix/native-actors/enemy-mycelium-8x1.png',
  './assets/pix/native-actors/enemy-split-8x1.png',
  './assets/pix/native-actors/enemy-thief-8x1.png',
  './assets/pix/native-actors/enemy-toxic-8x1.png',
  './assets/pix/hero64/bori.js',
  './assets/pix/hero64/mungchi.js',
  './assets/pix/hero64/eutteum.js', './assets/pix/hero64/click.js',
  './assets/pix/hero64/nabi.js',
  './assets/pix/hero64/fox.js',
  './assets/pix/hero64/penguin.js',
  './assets/pix/hero64/cat.js',
  './assets/pix/hero64/sprite.js',
  './assets/pix/hero64/newt.js',
  './assets/pix/hero64/puppy.js',
  // BG3 C1 field surfaces: small static art, without changing projection, gameplay or saves.
  './assets/pix/bg3-field-art.js',
  './assets/pix/bg3-field-scenery.js',
  './assets/battle-art/env-v2/battle.terrain.sand-pass.far.png',
  './assets/battle-art/env-v2/battle.terrain.sand-pass.mid.png',
  './assets/battle-art/env-v2/battle.terrain.sand-pass.road.png',
  './assets/battle-art/env-v2/battle.terrain.snow.far.png',
  './assets/battle-art/env-v2/battle.terrain.snow.mid.png',
  './assets/battle-art/env-v2/battle.terrain.snow.road.png',
  './assets/battle-art/env-v2/battle.terrain.city.far.png',
  './assets/battle-art/env-v2/battle.terrain.city.mid.png',
  './assets/battle-art/env-v2/battle.terrain.city.road.png',
  './assets/battle-art/env-v2/battle.terrain.forest.far.png',
  './assets/battle-art/env-v2/battle.terrain.forest.mid.png',
  './assets/battle-art/env-v2/battle.terrain.forest.road.png',
  './assets/battle-art/env-v2/battle.terrain.lava.far.png',
  './assets/battle-art/env-v2/battle.terrain.lava.mid.png',
  './assets/battle-art/env-v2/battle.terrain.lava.road.png',
  './assets/battle-art/env-v2/battle.terrain.park.far.png',
  './assets/battle-art/env-v2/battle.terrain.park.mid.png',
  './assets/battle-art/env-v2/battle.terrain.park.road.png',
  './assets/battle-art/env/bg3-obstacles.png',
  './assets/battle-art/env/bg3-saw-beveled.png',
  './assets/battle-art/env/bg3-cage-heads.png',
  './assets/battle-art/env/bg3-captive-specials.png',
  './assets/pix/bg3-cage-heads.generated.js',
  './assets/battle-art/env/bg3-supplies.png',
  './assets/battle-art/env/bg3-gates.png',
  './assets/battle-art/env/bg3-hazards.png',
  './assets/battle-art/env/bg3-scenery-p01-p02.png',
  './assets/battle-art/env/bg3-scenery-p03-p04.png',
  './assets/battle-art/env/bg3-scenery-p05-p06.png',
  './assets/battle-art/env/bg3-facility-a.png',
  './assets/battle-art/env/bg3-facility-b.png',
  './assets/pix/bg3-source.js', './assets/pix/bg3-infantry.js', './assets/pix/matrix.js',
  // BT-S06-A: #436 serious expressions; only the skill UI consumes these sources.
  './art-concepts/br-character/bori/bori-vn-serious-v01.webp',
  './art-concepts/br-character/cat/cat-vn-serious-v01.webp',
  './art-concepts/br-character/moru-sol/moru-fullbody-sol-v07-transparent.png',
  './art-concepts/br-character/mungchi/mungchi-vn-serious-v01.webp',
  './art-concepts/br-character/nabi/nabi-vn-serious-v01-standard.webp',
  './art-concepts/br-character/newt/newt-vn-serious-v01.webp',
  './art-concepts/br-character/penguin/penguin-vn-serious-v01.webp',
  './art-concepts/br-character/puppy/puppy-vn-serious-v01.webp',
  './art-concepts/br-character/sprite/sprite-vn-serious-v01.webp',
  './assets/vn-pose.js', './assets/vn-pose-registry.js',
  // AP-VN-POSE: all approved full-body expressions in the product export and offline shell.
  './art-concepts/br-character/bori/bori-vn-pose-happy-v01.webp',
  './art-concepts/br-character/bori/bori-vn-pose-sad-v01.webp',
  './art-concepts/br-character/bori/bori-vn-pose-serious-v01.webp',
  './art-concepts/br-character/bori/bori-signature-fullbody-v03.webp',
  './art-concepts/br-character/cat/cat-vn-pose-happy-v01.webp',
  './art-concepts/br-character/cat/cat-vn-pose-sad-v01.webp',
  './art-concepts/br-character/cat/cat-vn-pose-serious-v01.webp',
  './art-concepts/br-character/cat/cat-vn-pose-signature-v01.webp',
  './art-concepts/br-character/click/click-vn-pose-happy-v01.webp',
  './art-concepts/br-character/click/click-vn-pose-sad-v01.webp',
  './art-concepts/br-character/click/click-vn-pose-serious-v01.webp',
  './art-concepts/br-character/click/click-vn-pose-signature-v01.webp',
  './art-concepts/br-character/eutteum/eutteum-vn-pose-happy-v01.webp',
  './art-concepts/br-character/eutteum/eutteum-vn-pose-sad-v01.webp',
  './art-concepts/br-character/eutteum/eutteum-vn-pose-serious-v01.webp',
  './art-concepts/br-character/eutteum/eutteum-vn-pose-signature-v01.webp',
  './art-concepts/br-character/moru-sol/moru-sol-vn-pose-happy-v01.webp',
  './art-concepts/br-character/moru-sol/moru-sol-vn-pose-sad-v01.webp',
  './art-concepts/br-character/moru-sol/moru-sol-vn-pose-serious-v01.webp',
  './art-concepts/br-character/moru-sol/moru-sol-vn-pose-signature-v01.webp',
  './art-concepts/br-character/mungchi/mungchi-vn-base-v02-standard.webp',
  './art-concepts/br-character/mungchi/mungchi-vn-pose-happy-v02-standard.webp',
  './art-concepts/br-character/mungchi/mungchi-vn-pose-sad-v02-standard.webp',
  './art-concepts/br-character/mungchi/mungchi-vn-pose-serious-v02-standard.webp',
  './art-concepts/br-character/mungchi/mungchi-vn-pose-signature-v02-standard.webp',
  './art-concepts/br-character/nabi/nabi-vn-pose-happy-v01-standard.webp',
  './art-concepts/br-character/nabi/nabi-vn-pose-sad-v01-standard.webp',
  './art-concepts/br-character/nabi/nabi-vn-pose-serious-v01-standard.webp',
  './art-concepts/br-character/nabi/nabi-vn-pose-signature-v01-standard.webp',
  './art-concepts/br-character/newt/newt-vn-base-v02-proportion.webp',
  './art-concepts/br-character/newt/newt-vn-pose-happy-v02-proportion.webp',
  './art-concepts/br-character/newt/newt-vn-pose-sad-v02-proportion.webp',
  './art-concepts/br-character/newt/newt-vn-pose-serious-v02-proportion.webp',
  './art-concepts/br-character/newt/newt-vn-pose-signature-v02-proportion.webp',
  './art-concepts/br-character/penguin/penguin-vn-base-v02-proportion.webp',
  './art-concepts/br-character/penguin/penguin-vn-pose-happy-v02-proportion.webp',
  './art-concepts/br-character/penguin/penguin-vn-pose-sad-v02-proportion.webp',
  './art-concepts/br-character/penguin/penguin-vn-pose-serious-v02-proportion.webp',
  './art-concepts/br-character/penguin/penguin-vn-pose-signature-v02-proportion.webp',
  './art-concepts/br-character/puppy/puppy-vn-pose-happy-v01.webp',
  './art-concepts/br-character/puppy/puppy-vn-pose-sad-v01.webp',
  './art-concepts/br-character/puppy/puppy-vn-pose-serious-v01.webp',
  './art-concepts/br-character/puppy/puppy-vn-pose-signature-v01.webp',
  './art-concepts/br-character/sprite/sprite-vn-base-v02-proportion.webp',
  './art-concepts/br-character/sprite/sprite-vn-pose-happy-v02-proportion.webp',
  './art-concepts/br-character/sprite/sprite-vn-pose-sad-v02-proportion.webp',
  './art-concepts/br-character/sprite/sprite-vn-pose-serious-v02-proportion.webp',
  './art-concepts/br-character/sprite/sprite-vn-pose-signature-v03-proportion.webp',
  './art-concepts/br-character/click/click-fullbody-v15-transparent.png', './art-concepts/br-character/eutteum/eutteum-fullbody-v07-transparent.png',
  // AP-NPC/AP-BOSS-VN: approved supporting cast and boss-form VN portraits.
  './art-concepts/br-character/bcast/bcast-fullbody-v01-transparent.png',
  './art-concepts/br-character/bingsu/bingsu-fullbody-v01-transparent.png',
  './art-concepts/br-character/bogeul/bogeul-fullbody-v01-transparent.png',
  './art-concepts/br-character/chief/chief-fullbody-v01-transparent.png',
  './art-concepts/br-character/chief/chief-vn-pose-serious-v01.webp',
  './art-concepts/br-character/kongi/kongi-vn-base-v01.webp',
  './art-concepts/br-character/hareuruk/hareuruk-fullbody-v01-transparent.png',
  './art-concepts/br-character/jangchang/jangchang-fullbody-v01-transparent.png',
  './art-concepts/br-character/medic/medic-fullbody-v01-transparent.png',
  './art-concepts/br-character/p01Elder/p01Elder-fullbody-v01-transparent.png',
  './art-concepts/br-character/resident/resident-fullbody-v01-transparent.png',
  './art-concepts/br-character/urak/urak-fullbody-v01-transparent.png',
  './art-concepts/br-character/urak/urak-fullbody-king-v01-transparent.png',
  './art-concepts/br-character/urak/urak-fullbody-human-v01-transparent.png',
  './art-concepts/br-character/bingsu/bingsu-fullbody-king-v01-transparent.png',
  './art-concepts/br-character/jangchang/jangchang-fullbody-king-v01-transparent.png',
  './art-concepts/br-character/bogeul/bogeul-fullbody-king-v01-transparent.png',
  './art-concepts/br-character/hareuruk/hareuruk-fullbody-king-v01-transparent.png',
  './art-concepts/br-character/gomgom/gomgom-fullbody-general-v01-transparent.png',
  './art-concepts/br-character/gomgom/gomgom-fullbody-king-v01-transparent.png',
  './', './index.html', './manifest.webmanifest',
  './assets/vn-player.js', './assets/join-art.js', './assets/vn-surfaces.css', './assets/ux-r.css', './assets/ssd7.css',
  './assets/ui/buttons/button-primary-gold.png', './assets/ui/buttons/button-compact-navy.png', './assets/ui/buttons/button-compact-disabled.png', './assets/ui/panels/panel-plain-navy.png',
  './assets/ui/icons/icon-menu-settings.png', './assets/ui/icons/icon-site-village-v01.png', './assets/ui/icons/icon-wallet-blueprint-v01.png',
  './assets/ui/buttons/button-sortie-laurel.svg', './assets/ui/icons/icon-roster-group-v01.png', './assets/ui/icons/icon-growth-progress-v01.png', './assets/ui/icons/icon-battle-attack.png', './assets/ui/icons/icon-wallet-coins-v01.png', './assets/ui/icons/icon-menu-map.png', './assets/ui/icons/icon-site-maintenance-v01.png', './assets/ui/icons/icon-site-headquarters-v01.png', './assets/ui/icons/icon-site-training-v01.png', './assets/ui/icons/icon-menu-campfire.png',
  './assets/ux-r-art/ux-r-tactical-category-v01.webp',
  './assets/ux-r-art/ux-r-lobby-v01.webp', './assets/ux-r-art/ux-r-compact-buttons-v01.webp', './assets/ux-r-art/ux-r-navy-panel-v01.webp', './assets/ux-r-art/ux-r-tactical-panel-v01.webp',
  './assets/ux-r-art/ux-r-buttons-v01.webp', './assets/ux-r-art/ux-r-menu-icons-v01.webp', './assets/ux-r-art/ux-r-results-v01.webp', './assets/ux-r-art/ux-r-regions-p01-p03-v01.webp', './assets/ux-r-art/ux-r-regions-p04-p06-v01.webp', './assets/ux-r-art/ux-r-pause-v01.webp', './assets/ux-r-art/ux-r-section-divider-v01.webp', './assets/ux-r-art/ux-r-management-frame-v01.webp', './assets/ux-r-art/ux-r-management-nav-v01.webp',
  './art-concepts/common-emblem/squad-emblem-formal-v01.png',
  './assets/vn-ui/record-card.svg', './assets/vn-ui/archive-seal.svg', './assets/vn-ui/completion-medal-v02.webp',
  './assets/vn-ui/dialogue-frame.svg', './assets/vn-ui/speaker-plate.svg', './assets/vn-ui/control-button.svg', './assets/vn-ui/divider.svg',
  './assets/join-ui/title-laurel.svg', './assets/join-ui/quote-frame.svg', './assets/join-ui/motion-frame.svg', './assets/join-ui/button-gold.svg', './assets/join-ui/button-navy.svg', './assets/join-ui/identity-plaque.svg', './assets/join-ui/sparkles.svg', './assets/town/join-backdrop-v01.webp', './assets/vn-player.css', './art-concepts/br-character/mungchi/mungchi-hero-v07-transparent.png',
  './assets/main.js', './assets/topbar.js', './assets/bottomnav.js', './assets/alerts.js', './assets/core.js', './assets/render.js', './assets/view.js',
  './assets/domain/progress.js', './assets/domain/settlement.js', './assets/domain/defense.js', './assets/domain/village.js', './assets/battle/campaign-quest-facts.js',
  './assets/domain/wallet.js', './assets/catalog/wallet-data.js',
  './assets/domain/narrative-context.js', './assets/domain/narrative-condition.js', './assets/domain/scene.js',
  './assets/domain/relationship.js', './assets/domain/notice.js', './assets/domain/telemetry.js', './assets/catalog/narrative-data.js', './assets/catalog/narrative-product.js',
  './assets/catalog/compile.js',
  './assets/catalog/battle-common.js',
  './assets/catalog/battle-allies.js',
  './assets/catalog/battle-foes.js',
  './assets/catalog/battle-field.js',
  './assets/catalog/battle-facilities.js',
  './assets/catalog/battle-growth.js',
  './assets/catalog/battle-variants.js',
  './assets/battle/product.js',
  './assets/mode/campaign.js', './assets/mode/defense.js', './assets/mode/endless.js',
  './assets/c02.js', './assets/c02-scenes.js', './assets/catalog/c02-regions.generated.js', './assets/catalog/c02-vn.generated.js',
  './assets/mode/campaign-stage-definition.js',
  './assets/mode/map-types.js', './assets/mode/chapter-stages.js', './assets/mode/c01-campaign.js', './assets/mode/c02-campaign.js', './assets/mode/c02-balance.js',
  './assets/battle/campaign-session.js',
  './assets/battle/stage-routes.js',
  './assets/battle/campaign-view.js', './assets/battle/drag-input.js',
  './assets/battle/raid-session.js',
  './assets/battle/endless-product.js', './assets/battle/endless-session.js',
  './assets/battle/endless-ledger.js', './assets/battle/endless-loadout.js',
  './assets/battle/telegraph-view.js',
  './assets/battle/strike-aim.js',
  './assets/battle/boss-duel.js',
  './assets/battle/runtime.js',
  './assets/battle/growth.js',
  './assets/battle/squad.js',
  './assets/battle/forces.js',
  './assets/battle/hero-auto.js',
  './assets/battle/foes.js',
  './assets/battle/field.js',
  './assets/battle/facilities.js',
  './assets/battle/content.js',
  './assets/battle/projection.js',
  './assets/battle/targeting.js',
  './assets/battle/l2/engine.js',
  './assets/battle/l2/contracts.js',
  './assets/battle/l2/geometry.js',
  './assets/persistence/envelope.js', './assets/persistence/repository.js', './assets/persistence/idb.js',
  './assets/app/app.js', './assets/app/backup.js', './assets/app/catalog.js', './assets/app/commands.js', './assets/app/game.js',
  './assets/app/memory.js', './assets/app/owners.js', './assets/app/product.js', './assets/app/writer.js',
  './assets/kernel/hash.js', './assets/kernel/rng.js', './assets/kernel/math.js', './assets/kernel/contracts.js',
  './assets/battle/guides.js', './assets/battle/hud-status.js', './assets/battle/hud-status.css',
  './assets/battle/geometry.js', './assets/battle/terrain.js',
  './assets/battle/gate.js',
  './assets/catalog/combat-tuning.js',
  './assets/pix/bg3-vfx.js', './assets/pix/bg3-vfx-binding.js', './assets/pix/hero-vfx.js', './assets/pix/hero-fx-sheet.js', './assets/pix/hero-fx-clips.js', './assets/pix/common-fx.js',
  './assets/pix/art.js', './assets/pix/raster.js', './assets/pix/atlas.js', './assets/pix/hd.js', './assets/pix/hd-sheets.js', './assets/pix/font.js', './assets/pix/ground.js',
  './assets/pix/heroines.js', './assets/pix/foes.js', './assets/pix/biomes.js', './assets/pix/bosses.js', './assets/pix/boss-direct.js', './assets/pix/pets.js', './assets/pix/obstacles.js',
  './assets/audio.js', './assets/music.js', './assets/story-bgm.js', './assets/store.js', './assets/brstate.js', './assets/br.js', './assets/save.js', './assets/roster.js', './assets/c1.js', './assets/caltable.js', './assets/cyctable.js', './assets/insight.js', './assets/text-lines.js', './assets/patch.js', './assets/playlog.js', './assets/town.js', './assets/townview.js', './assets/townart.js', './assets/pix/townprops.js', './assets/pix/folk.js', './assets/pix/folk-walk.webp', './assets/mates.js', './assets/matesview.js', './assets/trainingview.js', './assets/training-guide.js', './assets/story.js', './assets/chronicle.js', './assets/storyview.js', './assets/scene-cover.js', './assets/guard.js', './assets/raidview.js', './assets/raidtable.js', './assets/defense.js', './assets/facilities.js', './assets/unlocks.js', './assets/village.js', './assets/newsview.js', './assets/bond.js', './assets/deco.js', './assets/send.js', './assets/town/atlas.webp',
  './assets/catalog/roster-legacy-data.js', './assets/catalog/roster-data.js', './assets/domain/roster.js',
  './assets/quest.js', './assets/lab.js', './assets/fieldview.js', './assets/fonts/jua.woff', './assets/town/hud-icons.webp', './assets/town/scene-gates.webp', './assets/town/town-cast.webp',
  './assets/settlement.css', './assets/settlementart.js', './assets/town/ridge.webp',
  './assets/town/portraits.webp', './assets/town/story-camp.webp', './assets/town/story-procession.webp',
  './assets/town/story-p01-dawn.webp',
  './assets/town/story-p01-infirmary.webp',
  './assets/town/story-p01-pass.webp',
  './assets/town/story-p01-rest-interior.webp',
  './assets/town/story-p01-rest-stop.webp',
  './assets/town/story-p01-shuttle.webp',
  './assets/town/story-p02-comms.webp',
  './assets/town/story-p02-dawn.webp',
  './assets/town/story-p02-outskirts.webp',
  './assets/town/story-p02-watchtower.webp',
  './assets/town/story-p03-archive.webp',
  './assets/town/story-p03-home.webp',
  './assets/town/story-p03-office.webp',
  './assets/town/story-p03-open-road.webp',
  './assets/town/story-p03-street.webp',
  './assets/town/story-p04-deep.webp',
  './assets/town/story-p04-forest.webp',
  './assets/town/story-p04-memorial.webp',
  './assets/town/story-p05-control.webp',
  './assets/town/story-p05-plant.webp',
  './assets/town/story-p05-valley.webp',
  './assets/town/story-p05-workshop.webp',
  './assets/town/story-p06-entrance.webp',
  './assets/town/story-p06-plaza.webp',
  './assets/town/story-p06-reopened.webp',
  './assets/town/story-c02-p06-exit-morning.webp',
  './assets/town/story-c02-p06-farewell.webp',
  './assets/town/story-c02-p06-last-parade.webp',
  './assets/town/story-c02-p03-sister-memorial.webp',
  './assets/town/story-c02-p06-rift.webp',
  './assets/town/story-town-infirmary.webp',
  './assets/town/story-c02-p02-captain-relief.webp',
  './assets/town/story-c02-p01-driver-rescue.webp',
  './assets/town/story-p04-memorial-clean.webp',
  './assets/town/story-town-campfire.webp',
  './assets/town/story-town-hq.webp',
  './assets/town/story-town-lit.webp',
  './assets/town/story-town-night.webp',
  './assets/town/story-town-plaza.webp',
  './assets/town/story-town-infirmary-window.webp',
  './assets/town/story-town-plaza-bench.webp',
  './assets/town/story-town-plaza-open.webp',
  './assets/town/story-town-training-dusk.webp',
  './assets/town/story-town-comms.webp',
  './assets/town/story-town-herb.webp',
  './assets/town/story-town-soup.webp',
  './assets/town/story-town-first-site.webp',
  './assets/town/story-town-first-night.webp',
  './assets/town/story-town-memorial.webp',
  './assets/town/story-town-training.webp',
  './assets/town/story-town-workshop.webp',
  './assets/town/story-town-lab.webp',
  './assets/town/story-town-dorm.webp',
  './assets/town/story-town-dining.webp',
  './assets/town/story-town-market.webp',
  './assets/town/story-town-broadcast.webp',
  './assets/town/story-town-watch.webp',
  './assets/town/story-campfire.webp', './assets/town/story-mask.webp', './assets/town/story-festival.webp', './assets/town/story-dawn.webp',
  './assets/battle-art/cutin-mungchi.webp', './assets/battle-art/cutin-fox.webp', './assets/battle-art/cutin-bori.webp', './assets/battle-art/cutin-penguin.webp', './assets/battle-art/cutin-nabi.webp', './assets/battle-art/cutin-cat.webp', './assets/battle-art/cutin-sprite.webp', './assets/battle-art/cutin-newt.webp', './assets/battle-art/cutin-puppy.webp',
  // 전투 HD 도트 원본(pix/hd-sheets.js — tools/battle-hd.mjs 생성; 지역 없는 것만. 지역 원본은 그 지역에 갈 때 받는다)
  './assets/battle-art/hd/battle.boss.uragi.normal.png', './assets/battle-art/hd/battle.obstacle.boulder.png', './assets/battle-art/hd/battle.foe.brute.default.png', './assets/battle-art/hd/battle.facility.barricade.level1.png', './assets/battle-art/hd/battle.facility.bell.level1.png', './assets/battle-art/hd/battle.facility.infirmary.level1.png', './assets/battle-art/hd/battle.facility.lamp.level1.png', './assets/battle-art/hd/battle.facility.magazine.level1.png', './assets/battle-art/hd/battle.facility.mg_tower.level1.png', './assets/battle-art/hd/battle.facility.mortar.level1.png', './assets/battle-art/hd/battle.facility.tower.level1.png', './assets/battle-art/hd/battle.obstacle.cage.png', './assets/battle-art/hd/battle.obstacle.crate.png', './assets/battle-art/hd/battle.obstacle.armored-door.png', './assets/battle-art/hd/battle.obstacle.reward-crate.png', './assets/battle-art/hd/battle.obstacle.shutter.png', './assets/battle-art/hd/battle.obstacle.wall.png', './assets/battle-art/hd/battle.foe.suicide.default.png', './assets/battle-art/hd/battle.foe.cannon.default.png', './assets/battle-art/hd/battle.foe.cart.default.png', './assets/battle-art/hd/battle.foe.fire.default.png', './assets/battle-art/hd/battle.foe.healer.default.png', './assets/battle-art/hd/battle.foe.ice.default.png', './assets/battle-art/hd/battle.foe.mole.default.png', './assets/battle-art/hd/battle.foe.mycelium.default.png', './assets/battle-art/hd/battle.foe.officer.default.png', './assets/battle-art/hd/battle.foe.shield.default.png', './assets/battle-art/hd/battle.foe.split.default.png', './assets/battle-art/hd/battle.foe.thief.default.png', './assets/battle-art/hd/battle.foe.contaminated.default.png', './assets/battle-art/hd/battle.obstacle.drum.png', './assets/battle-art/hd/battle.obstacle.drum-roll.png', './assets/battle-art/hd/battle.ally.flame.default.png', './assets/battle-art/hd/battle.foe.grunt.default.png', './assets/battle-art/hd/battle.hero.bori.default.png', './assets/battle-art/hd/battle.hero.cat.default.png', './assets/battle-art/hd/battle.hero.fox.default.png', './assets/battle-art/hd/battle.hero.mungchi.default.png', './assets/battle-art/hd/battle.hero.nabi.default.png', './assets/battle-art/hd/battle.hero.newt.default.png', './assets/battle-art/hd/battle.hero.penguin.default.png', './assets/battle-art/hd/battle.hero.puppy.default.png', './assets/battle-art/hd/battle.hero.sprite.default.png', './assets/battle-art/hd/battle.obstacle.mine.png', './assets/battle-art/hd/battle.ally.medic.default.png', './assets/battle-art/hd/battle.ally.rocket.default.png', './assets/battle-art/hd/battle.foe.runner.default.png', './assets/battle-art/hd/battle.obstacle.saw.png', './assets/battle-art/hd/battle.ally.sniper.default.png', './assets/battle-art/hd/battle.ally.soldier.default.png', './assets/battle-art/hd/battle.foe.spit.default.png', './assets/battle-art/hd/battle.ally.sq10.default.png', './assets/battle-art/hd/battle.ally.sq100.default.png', './assets/battle-art/hd/battle.ally.sq1000.default.png',
  // 영웅 정지 컷 시작
  './art-concepts/br-character/mungchi/mungchi-base-bust-square-v02-still.webp',
  './art-concepts/br-character/mungchi/mungchi-happy-bust-square-v04-still.webp',
  './art-concepts/br-character/mungchi/mungchi-sad-bust-square-v02-still.webp',
  './art-concepts/br-character/mungchi/mungchi-serious-bust-square-v02-still.webp',
  './art-concepts/br-character/mungchi/mungchi-megaphone-loop-v01-transparent-v04-camp-still.webp',
  './art-concepts/br-character/mungchi/mungchi-happy-gemini-v01-transparent-still.webp',
  './art-concepts/br-character/mungchi/mungchi-sad-gemini-v01-transparent-v04-still.webp',
  './art-concepts/br-character/mungchi/mungchi-serious-gemini-v01-transparent-v05-still.webp',
  './art-concepts/br-character/mungchi/mungchi-signature-gemini-v04-user-transparent-v04-still.webp',
  './art-concepts/br-character/moru-sol/moru-base-bust-square-v02-still.webp',
  './art-concepts/br-character/moru-sol/moru-happy-bust-square-v03-still.webp',
  './art-concepts/br-character/moru-sol/moru-sad-bust-square-v01-aligned-still.webp',
  './art-concepts/br-character/moru-sol/moru-serious-bust-square-v01-still.webp',
  './art-concepts/br-character/moru-sol/moru-front-v11-transparent-v03-camp-still.webp',
  './art-concepts/br-character/moru-sol/moru-happy-gemini-v02-transparent-v04-still.webp',
  './art-concepts/br-character/moru-sol/moru-sad-gemini-v02-transparent-v04-still.webp',
  './art-concepts/br-character/moru-sol/moru-serious-gemini-v01-transparent-v04-still.webp',
  './art-concepts/br-character/moru-sol/moru-signature-gemini-v02-transparent-v05-still.webp',
  './art-concepts/br-character/bori/bori-base-v02-square-still.webp',
  './art-concepts/br-character/bori/bori-happy-v02-square-still.webp',
  './art-concepts/br-character/bori/bori-sad-v02-square-still.webp',
  './art-concepts/br-character/bori/bori-serious-v02-square-still.webp',
  './art-concepts/br-character/bori/bori-gemini-notebook-green-v04-transparent-v04-camp-still.webp',
  './art-concepts/br-character/bori/bori-happy-gemini-v01-transparent-v04-still.webp',
  './art-concepts/br-character/bori/bori-sad-gemini-v01-transparent-v04-still.webp',
  './art-concepts/br-character/bori/bori-serious-gemini-v02-transparent-v04-still.webp',
  './art-concepts/br-character/bori/bori-signature-gemini-v02-transparent-v04-still.webp',
  './art-concepts/br-character/nabi/nabi-base-bust-square-v02-still.webp',
  './art-concepts/br-character/nabi/nabi-happy-bust-square-v01-still.webp',
  './art-concepts/br-character/nabi/nabi-sad-bust-square-v02-still.webp',
  './art-concepts/br-character/nabi/nabi-serious-bust-square-v05-close-still.webp',
  './art-concepts/br-character/nabi/nabi-radio-key-green-v01-transparent-v04-camp-still.webp',
  './art-concepts/br-character/nabi/nabi-happy-gemini-v04-transparent-v04-still.webp',
  './art-concepts/br-character/nabi/nabi-sad-gemini-v01-transparent-v07-still.webp',
  './art-concepts/br-character/nabi/nabi-serious-gemini-v01-transparent-v07-still.webp',
  './art-concepts/br-character/nabi/nabi-signature-gemini-v01-transparent-v07-still.webp',
  './art-concepts/br-character/penguin/penguin-base-v02-square-still.webp',
  './art-concepts/br-character/penguin/penguin-happy-v02-square-still.webp',
  './art-concepts/br-character/penguin/penguin-sad-v02-square-still.webp',
  './art-concepts/br-character/penguin/penguin-serious-v02-square-still.webp',
  './art-concepts/br-character/penguin/bangul-headset-loop-v01-transparent-v04-camp-still.webp',
  './art-concepts/br-character/penguin/bangul-happy-gemini-v02-transparent-v05-still.webp',
  './art-concepts/br-character/penguin/bangul-sad-gemini-v01-transparent-v04-still.webp',
  './art-concepts/br-character/penguin/bangul-serious-gemini-v02-transparent-v04-still.webp',
  './art-concepts/br-character/penguin/bangul-signature-gemini-v01-transparent-v04-still.webp',
  './art-concepts/br-character/cat/cat-base-v01-square-still.webp',
  './art-concepts/br-character/cat/cat-happy-v01-square-still.webp',
  './art-concepts/br-character/cat/cat-sad-v01-square-still.webp',
  './art-concepts/br-character/cat/cat-serious-v01-square-still.webp',
  './art-concepts/br-character/cat/jjokji-front-v01-transparent-v03-camp-still.webp',
  './art-concepts/br-character/cat/jjokji-happy-gemini-v06-transparent-v04-still.webp',
  './art-concepts/br-character/cat/jjokji-sad-gemini-v04-transparent-v04-still.webp',
  './art-concepts/br-character/cat/jjokji-serious-gemini-v02-transparent-v04-still.webp',
  './art-concepts/br-character/cat/jjokji-signature-gemini-v02-transparent-v04-still.webp',
  './art-concepts/br-character/sprite/sprite-base-v01-square-still.webp',
  './art-concepts/br-character/sprite/sprite-happy-v01-square-still.webp',
  './art-concepts/br-character/sprite/sprite-sad-v01-square-still.webp',
  './art-concepts/br-character/sprite/sprite-serious-v01-square-still.webp',
  './art-concepts/br-character/sprite/iseul-walk-cutout-v09-transparent-v04-camp-still.webp',
  './art-concepts/br-character/sprite/iseul-happy-gemini-v01-transparent-v04-still.webp',
  './art-concepts/br-character/sprite/iseul-sad-gemini-v01-transparent-v04-still.webp',
  './art-concepts/br-character/sprite/iseul-serious-gemini-v02-transparent-v04-still.webp',
  './art-concepts/br-character/sprite/iseul-signature-gemini-v03-transparent-v05-still.webp',
  './art-concepts/br-character/newt/newt-base-v01-square-still.webp',
  './art-concepts/br-character/newt/newt-happy-v04-square-still.webp',
  './art-concepts/br-character/newt/newt-sad-v04-square-still.webp',
  './art-concepts/br-character/newt/newt-serious-v01-square-still.webp',
  './art-concepts/br-character/newt/yeongcha-front-v08-transparent-v03-camp-still.webp',
  './art-concepts/br-character/newt/yeongcha-happy-gemini-v02-transparent-v04-still.webp',
  './art-concepts/br-character/newt/yeongcha-sad-gemini-user-v01-transparent-v05-still.webp',
  './art-concepts/br-character/newt/yeongcha-serious-gemini-v01-transparent-v04-still.webp',
  './art-concepts/br-character/newt/yeongcha-signature-gemini-v01-transparent-v04-still.webp',
  './art-concepts/br-character/puppy/puppy-base-v01-square-still.webp',
  './art-concepts/br-character/puppy/puppy-happy-v01-square-still.webp',
  './art-concepts/br-character/puppy/puppy-sad-v05-square-still.webp',
  './art-concepts/br-character/puppy/puppy-serious-v02-square-still.webp',
  './art-concepts/br-character/puppy/jjallang-front-keygreen-v01-transparent-v04-camp-still.webp',
  './art-concepts/br-character/puppy/jjallang-happy-gemini-v02-transparent-v07-still.webp',
  './art-concepts/br-character/puppy/jjallang-sad-gemini-v02-transparent-v07-still.webp',
  './art-concepts/br-character/puppy/jjallang-serious-gemini-v01-transparent-v07-still.webp',
  './art-concepts/br-character/puppy/jjallang-signature-gemini-v01-transparent-v07-still.webp',
  './art-concepts/br-character/eutteum/eutteum-base-v02-square-still.webp',
  './art-concepts/br-character/eutteum/eutteum-happy-v02-square-still.webp',
  './art-concepts/br-character/eutteum/eutteum-sad-v01-square-still.webp',
  './art-concepts/br-character/eutteum/eutteum-serious-v01-square-still.webp',
  './art-concepts/br-character/eutteum/eutteum-front-keygreen-v02-transparent-v04-camp-still.webp',
  './art-concepts/br-character/eutteum/eutteum-happy-gemini-v01-transparent-v05-still.webp',
  './art-concepts/br-character/eutteum/eutteum-sad-gemini-v01-transparent-v05-still.webp',
  './art-concepts/br-character/eutteum/eutteum-serious-gemini-v02-transparent-v05-still.webp',
  './art-concepts/br-character/eutteum/eutteum-signature-gemini-v01-transparent-v05-still.webp',
  './art-concepts/br-character/click/click-base-v01-square-still.webp',
  './art-concepts/br-character/click/click-happy-v01-square-still.webp',
  './art-concepts/br-character/click/click-sad-v01-square-still.webp',
  './art-concepts/br-character/click/click-serious-v01-square-still.webp',
  './art-concepts/br-character/click/ddalkkak-front-peace-v03-transparent-v04-camp-still.webp',
  './art-concepts/br-character/click/click-happy-gemini-v01-transparent-v05-still.webp',
  './art-concepts/br-character/click/click-sad-gemini-v01-transparent-v05-still.webp',
  './art-concepts/br-character/click/click-serious-gemini-v01-transparent-v05-still.webp',
  './art-concepts/br-character/click/click-signature-gemini-v02-transparent-v05-still.webp',
  // 영웅 정지 컷 끝
  './assets/icon.svg', './assets/icon-180.png', './assets/icon-192.png', './assets/icon-512.png', './assets/icon-512-maskable.png',
];
// 큰 원화는 해당 단계 마을을 열 때 오프라인 캐시에 담는다.
const TOWN_PLATES = new Set([
  './assets/town/town-b-v1.webp', './assets/town/town-b-v2.webp', './assets/town/town-b-v3.webp', './assets/town/town-b-v4.webp',
  './assets/town/story-mungchi-bond02-old-photo.webp', './assets/town/story-p06-empty-costume.webp',
  './assets/town/story-p06-empty-chair.webp',
  './assets/town/story-p01-settlement-bag.webp',
  './assets/town/story-moru-bond05-carry.webp',
  './assets/town/story-p04-drying-cloth.webp',
  './assets/town/story-p02-village-volunteers.webp',
  './assets/town/story-bori-bond05-doodles.webp',
  './assets/town/story-mungchi-bond02-pose.webp',
  './assets/town/story-bori-bond02-record.webp',
  './art-concepts/br-character/moru-sol/p01-rescue-cg-v01.webp',
].map((path) => new URL(path, self.registration.scope).href));
// 영웅 모션(상반신 · 모닥불 전신)은 화면에 보이는 한 장만 요청하고 정지 컷은 SHELL에 있다. 해시는 내용 확인용 — 업데이트 때 받아 둔 파일이 그대로면 이어 쓴다(tools/hero-motions.py가 쓴다).
const HERO_MOTIONS = new Map([
  ['./art-concepts/br-character/mungchi/mungchi-base-bust-square-v02-product.webp', 'ad6f99097bd46b9c'],
  ['./art-concepts/br-character/mungchi/mungchi-happy-bust-square-v04-product.webp', '1ee90d7b7919ad68'],
  ['./art-concepts/br-character/mungchi/mungchi-sad-bust-square-v02-product.webp', '55816fc2ea8114f7'],
  ['./art-concepts/br-character/mungchi/mungchi-serious-bust-square-v02-product.webp', 'd6f5ec24c09d43b3'],
  ['./art-concepts/br-character/mungchi/mungchi-megaphone-loop-v01-transparent-v04-camp-product.webp', '095f808c588d311f'],
  ['./art-concepts/br-character/mungchi/mungchi-happy-gemini-v01-transparent-product.webp', 'e36dffcee7fbb01a'],
  ['./art-concepts/br-character/mungchi/mungchi-sad-gemini-v01-transparent-v04-product.webp', '6356409cb322d51d'],
  ['./art-concepts/br-character/mungchi/mungchi-serious-gemini-v01-transparent-v05-product.webp', '73f07fb95f7423cf'],
  ['./art-concepts/br-character/mungchi/mungchi-signature-gemini-v04-user-transparent-v04-product.webp', '10cb639858abe9ad'],
  ['./art-concepts/br-character/moru-sol/moru-base-bust-square-v02-product.webp', '7f582a7b84690262'],
  ['./art-concepts/br-character/moru-sol/moru-happy-bust-square-v03-product.webp', '4419c7e44bed9295'],
  ['./art-concepts/br-character/moru-sol/moru-sad-bust-square-v01-aligned-product.webp', '61832c99d862b0fc'],
  ['./art-concepts/br-character/moru-sol/moru-serious-bust-square-v01-product.webp', 'd41501bcf0a2f0e9'],
  ['./art-concepts/br-character/moru-sol/moru-front-v11-transparent-v03-camp-product.webp', 'e4daf67b8f85dfc9'],
  ['./art-concepts/br-character/moru-sol/moru-happy-gemini-v02-transparent-v04-product.webp', '3b3010d47908918f'],
  ['./art-concepts/br-character/moru-sol/moru-sad-gemini-v02-transparent-v04-product.webp', '837cdbd9627652ed'],
  ['./art-concepts/br-character/moru-sol/moru-serious-gemini-v01-transparent-v04-product.webp', '259957b26cf3680a'],
  ['./art-concepts/br-character/moru-sol/moru-signature-gemini-v02-transparent-v05-product.webp', 'cd89ca272674ba21'],
  ['./art-concepts/br-character/bori/bori-base-v02-square-product.webp', 'b9e23ec69b72202f'],
  ['./art-concepts/br-character/bori/bori-happy-v02-square-product.webp', 'dd3ca1d25b917a11'],
  ['./art-concepts/br-character/bori/bori-sad-v02-square-product.webp', '2becf456614ea4d4'],
  ['./art-concepts/br-character/bori/bori-serious-v02-square-product.webp', '32a481e5c6e8d9c5'],
  ['./art-concepts/br-character/bori/bori-gemini-notebook-green-v04-transparent-v04-camp-product.webp', '75c4511e5e16f737'],
  ['./art-concepts/br-character/bori/bori-happy-gemini-v01-transparent-v04-product.webp', '39483ae65a91d388'],
  ['./art-concepts/br-character/bori/bori-sad-gemini-v01-transparent-v04-product.webp', '49593dfece85b4ee'],
  ['./art-concepts/br-character/bori/bori-serious-gemini-v02-transparent-v04-product.webp', 'e92eb32a4696a455'],
  ['./art-concepts/br-character/bori/bori-signature-gemini-v02-transparent-v04-product.webp', 'f0185edf7b6c669d'],
  ['./art-concepts/br-character/nabi/nabi-base-bust-square-v02-product.webp', '7ad87bd2d74296d3'],
  ['./art-concepts/br-character/nabi/nabi-happy-bust-square-v01-product.webp', '1a0357e77ff5aac8'],
  ['./art-concepts/br-character/nabi/nabi-sad-bust-square-v02-product.webp', 'a62ce471fb70898e'],
  ['./art-concepts/br-character/nabi/nabi-serious-bust-square-v05-close-product.webp', '2766941b675567cc'],
  ['./art-concepts/br-character/nabi/nabi-radio-key-green-v01-transparent-v04-camp-product.webp', 'fb4437dc3a396254'],
  ['./art-concepts/br-character/nabi/nabi-happy-gemini-v04-transparent-v04-product.webp', '267ee9537906b8a5'],
  ['./art-concepts/br-character/nabi/nabi-sad-gemini-v01-transparent-v07-product.webp', '5a64cea3948bd2a1'],
  ['./art-concepts/br-character/nabi/nabi-serious-gemini-v01-transparent-v07-product.webp', 'e569f5420cfb1c9f'],
  ['./art-concepts/br-character/nabi/nabi-signature-gemini-v01-transparent-v07-product.webp', 'fbed6cdae010b369'],
  ['./art-concepts/br-character/penguin/penguin-base-v02-square-product.webp', '98d07b6d77c1409c'],
  ['./art-concepts/br-character/penguin/penguin-happy-v02-square-product.webp', '1d0978aa5c4a1ef5'],
  ['./art-concepts/br-character/penguin/penguin-sad-v02-square-product.webp', '1339ba6d8a0fe174'],
  ['./art-concepts/br-character/penguin/penguin-serious-v02-square-product.webp', 'b6b2008964c94150'],
  ['./art-concepts/br-character/penguin/bangul-headset-loop-v01-transparent-v04-camp-product.webp', 'd5867746bc19f97c'],
  ['./art-concepts/br-character/penguin/bangul-happy-gemini-v02-transparent-v05-product.webp', '50fd125b697fd141'],
  ['./art-concepts/br-character/penguin/bangul-sad-gemini-v01-transparent-v04-product.webp', 'ea703d9dbad2ecb5'],
  ['./art-concepts/br-character/penguin/bangul-serious-gemini-v02-transparent-v04-product.webp', '7bd48eef994fa693'],
  ['./art-concepts/br-character/penguin/bangul-signature-gemini-v01-transparent-v04-product.webp', 'cd811135664ed175'],
  ['./art-concepts/br-character/cat/cat-base-v01-square-product.webp', 'da08d9595c4708bb'],
  ['./art-concepts/br-character/cat/cat-happy-v01-square-product.webp', '857bd37aed1e5382'],
  ['./art-concepts/br-character/cat/cat-sad-v01-square-product.webp', '5e9b3a8583c711b6'],
  ['./art-concepts/br-character/cat/cat-serious-v01-square-product.webp', 'c8f84f69461dd923'],
  ['./art-concepts/br-character/cat/jjokji-front-v01-transparent-v03-camp-product.webp', 'a0dd8bc69dc4c6ab'],
  ['./art-concepts/br-character/cat/jjokji-happy-gemini-v06-transparent-v04-product.webp', '8a8bb26664040d54'],
  ['./art-concepts/br-character/cat/jjokji-sad-gemini-v04-transparent-v04-product.webp', '6dc87b9518cad4c2'],
  ['./art-concepts/br-character/cat/jjokji-serious-gemini-v02-transparent-v04-product.webp', 'fc9f4ac55c1040f5'],
  ['./art-concepts/br-character/cat/jjokji-signature-gemini-v02-transparent-v04-product.webp', '43da25d1d7730b2a'],
  ['./art-concepts/br-character/sprite/sprite-base-v01-square-product.webp', '21424f145a721ce5'],
  ['./art-concepts/br-character/sprite/sprite-happy-v01-square-product.webp', 'ec0689c1dc3eb826'],
  ['./art-concepts/br-character/sprite/sprite-sad-v01-square-product.webp', 'e2fff9a54b40eec4'],
  ['./art-concepts/br-character/sprite/sprite-serious-v01-square-product.webp', '74971304c21a0aaf'],
  ['./art-concepts/br-character/sprite/iseul-walk-cutout-v09-transparent-v04-camp-product.webp', 'c510c221a953ab74'],
  ['./art-concepts/br-character/sprite/iseul-happy-gemini-v01-transparent-v04-product.webp', '35eae53974c9d92d'],
  ['./art-concepts/br-character/sprite/iseul-sad-gemini-v01-transparent-v04-product.webp', '8460fc4724c5fcd4'],
  ['./art-concepts/br-character/sprite/iseul-serious-gemini-v02-transparent-v04-product.webp', '09375cb270e3fb8e'],
  ['./art-concepts/br-character/sprite/iseul-signature-gemini-v03-transparent-v05-product.webp', '38e1adcc254641df'],
  ['./art-concepts/br-character/newt/newt-base-v01-square-product.webp', '9b9670798eb2dcdf'],
  ['./art-concepts/br-character/newt/newt-happy-v04-square-product.webp', 'bb4c12a9b6ca5a52'],
  ['./art-concepts/br-character/newt/newt-sad-v04-square-product.webp', '6675fdab29bc8584'],
  ['./art-concepts/br-character/newt/newt-serious-v01-square-product.webp', '1140966c7a5602d6'],
  ['./art-concepts/br-character/newt/yeongcha-front-v08-transparent-v03-camp-product.webp', 'aaa24144fdc76a5b'],
  ['./art-concepts/br-character/newt/yeongcha-happy-gemini-v02-transparent-v04-product.webp', 'ae4cb18af2090374'],
  ['./art-concepts/br-character/newt/yeongcha-sad-gemini-user-v01-transparent-v05-product.webp', '3aedc63b92438d01'],
  ['./art-concepts/br-character/newt/yeongcha-serious-gemini-v01-transparent-v04-product.webp', '2e0a6e05789f1030'],
  ['./art-concepts/br-character/newt/yeongcha-signature-gemini-v01-transparent-v04-product.webp', 'f9cba777292d08d3'],
  ['./art-concepts/br-character/puppy/puppy-base-v01-square-product.webp', '07496847f107350d'],
  ['./art-concepts/br-character/puppy/puppy-happy-v01-square-product.webp', '27de472ca25c21a5'],
  ['./art-concepts/br-character/puppy/puppy-sad-v05-square-product.webp', '0d19b24dca06059f'],
  ['./art-concepts/br-character/puppy/puppy-serious-v02-square-product.webp', '81908babaf3e6824'],
  ['./art-concepts/br-character/puppy/jjallang-front-keygreen-v01-transparent-v04-camp-product.webp', '15c498d359c41d30'],
  ['./art-concepts/br-character/puppy/jjallang-happy-gemini-v02-transparent-v07-product.webp', '33f2e1e1c8c742e4'],
  ['./art-concepts/br-character/puppy/jjallang-sad-gemini-v02-transparent-v07-product.webp', 'd11bf4335e414dd8'],
  ['./art-concepts/br-character/puppy/jjallang-serious-gemini-v01-transparent-v07-product.webp', '5501bcd8db643509'],
  ['./art-concepts/br-character/puppy/jjallang-signature-gemini-v01-transparent-v07-product.webp', '31bb15e236d86fc4'],
  ['./art-concepts/br-character/eutteum/eutteum-base-v02-square-product.webp', '904ad75eb389f039'],
  ['./art-concepts/br-character/eutteum/eutteum-happy-v02-square-product.webp', 'b258e888d1eb9271'],
  ['./art-concepts/br-character/eutteum/eutteum-sad-v01-square-product.webp', '60884d597dbaad3c'],
  ['./art-concepts/br-character/eutteum/eutteum-serious-v01-square-product.webp', 'bb898990d3d1d065'],
  ['./art-concepts/br-character/eutteum/eutteum-front-keygreen-v02-transparent-v04-camp-product.webp', '7366e71ab8de9a71'],
  ['./art-concepts/br-character/eutteum/eutteum-happy-gemini-v01-transparent-v05-product.webp', '60aa703e4996e76f'],
  ['./art-concepts/br-character/eutteum/eutteum-sad-gemini-v01-transparent-v05-product.webp', 'f61f5e97dd799d36'],
  ['./art-concepts/br-character/eutteum/eutteum-serious-gemini-v02-transparent-v05-product.webp', 'e1bbbfb76259ca9d'],
  ['./art-concepts/br-character/eutteum/eutteum-signature-gemini-v01-transparent-v05-product.webp', '14ee229a7a4a0690'],
  ['./art-concepts/br-character/click/click-base-v01-square-product.webp', '52e7a77bf012e143'],
  ['./art-concepts/br-character/click/click-happy-v01-square-product.webp', '330dd980c56db554'],
  ['./art-concepts/br-character/click/click-sad-v01-square-product.webp', 'f5f411097c9d9373'],
  ['./art-concepts/br-character/click/click-serious-v01-square-product.webp', '5eaf26d7f12bad1a'],
  ['./art-concepts/br-character/click/ddalkkak-front-peace-v03-transparent-v04-camp-product.webp', '7fe171ab516ea319'],
  ['./art-concepts/br-character/click/click-happy-gemini-v01-transparent-v05-product.webp', '5580d1668f7af813'],
  ['./art-concepts/br-character/click/click-sad-gemini-v01-transparent-v05-product.webp', '933b7253b3b00288'],
  ['./art-concepts/br-character/click/click-serious-gemini-v01-transparent-v05-product.webp', 'ce90524519fac75e'],
  ['./art-concepts/br-character/click/click-signature-gemini-v02-transparent-v05-product.webp', '274050b0f7460b24'],
].map(([path, hash]) => [new URL(path, self.registration.scope).href, hash]));
const DEV_VN = new URL('./dev/vn', self.registration.scope).pathname;
const SHELL_PATHS = new Set(SHELL.map((path) => new URL(path, self.registration.scope).pathname));
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
const plateLoads = new Map();
self.addEventListener('install', (e) => {
  e.waitUntil(warmShell().then(() => self.skipWaiting()));
});
// LOAD-05: a new version re-checks every shell file with the server but downloads only what changed. A file the
// previous version cached is asked for with its own validator (ETag / Last-Modified); 304 keeps the cached copy,
// anything else takes the new body. Files with no previous copy bypass the HTTP cache, as before, so an older
// HTTP-fresh ESM never mixes into the new shell. All-or-nothing like cache.addAll: a failure drops the new cache.
const WARM_LIMIT = 8;
async function warmShell() {
  const previous = (await caches.keys()).filter((k) => k.startsWith('squad-') && k !== VERSION);
  const cache = await caches.open(VERSION);
  const paths = [...SHELL, ...[...TOWN_PLATES].map((href) => ({ href, optional: true }))];
  let next = 0;
  const worker = async () => {
    while (next < paths.length) {
      const entry = paths[next++], optional = typeof entry !== 'string';
      const request = new Request(optional ? entry.href : entry);
      const kept = await previousCopy(previous, request);
      if (optional && !kept) continue; // town plates are cached when their town opens, not at install
      const response = await revalidate(request, kept);
      if (!response.ok) {
        if (optional) continue;
        throw new TypeError('shell file failed: ' + request.url + ' ' + response.status);
      }
      await cache.put(request, response);
    }
  };
  try { await Promise.all(Array.from({ length: WARM_LIMIT }, worker)); }
  catch (err) { await caches.delete(VERSION); throw err; }
  await keepMotions(previous, cache);
}
// 받아 둔 영웅 모션은 서버에 묻지 않고 내용으로 가린다: 새 버전의 해시와 같으면 옮기고, 바뀌었으면 두고 가 다음에 볼 때 받는다.
// 배포할 때마다 ETag · 수정 시각이 바뀌는 서버에서도 다시 받지 않는다. 옮기지 못해도 설치는 계속한다.
async function keepMotions(previous, cache) {
  for (const [href, hash] of HERO_MOTIONS) {
    try {
      const kept = await previousCopy(previous, href);
      if (!kept) continue;
      const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', await kept.clone().arrayBuffer()));
      if ([...bytes.subarray(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('') === hash) await cache.put(href, kept);
    } catch { /* 저장 공간이 부족하면 다음에 볼 때 받는다 */ }
  }
}
async function previousCopy(names, request) {
  for (const name of names) {
    const hit = await (await caches.open(name)).match(request);
    if (hit && hit.ok) return hit;
  }
  return undefined;
}
async function revalidate(request, kept) {
  const etag = kept?.headers.get('ETag'), modified = kept?.headers.get('Last-Modified');
  if (!etag && !modified) return fetch(request, { cache: 'reload' });
  const headers = new Headers(etag ? { 'If-None-Match': etag } : { 'If-Modified-Since': modified });
  const response = await fetch(request.url, { headers, cache: 'no-store' });
  return response.status === 304 ? kept : response;
}
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('squad-') && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (TOWN_PLATES.has(req.url) || HERO_MOTIONS.has(req.url)) {
    e.respondWith(townPlate(req.url).catch(() => Response.error()));
    return;
  }
  if (FONT_HOSTS.includes(url.hostname)) { e.respondWith(cacheFirst(req)); return; }
  if (url.origin !== self.location.origin || !url.pathname.includes('/squad/')) return;
  if (url.pathname === DEV_VN || url.pathname.startsWith(DEV_VN + '/')) return;
  // Network-first still revalidates shell files instead of mixing a prior
  // HTTP-cache entry with ESM imports from the newly installed worker.
  const shellRequest = SHELL_PATHS.has(url.pathname);
  e.respondWith(fetch(req, shellRequest ? { cache: 'no-cache' } : undefined).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)).catch(() => {}); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true })
    .then((r) => r || (req.mode === 'navigate' ? caches.match('./index.html') : null))
    .then((r) => r || Response.error())));
});
async function townPlate(url) {
  let load = plateLoads.get(url);
  if (!load) {
    load = (async () => {
      const cache = await caches.open(VERSION);
      const hit = await cache.match(url);
      if (hit) return hit;
      const response = await fetch(url);
      if (response.ok) {
        try { await cache.put(url, response.clone()); } catch { /* 저장 공간이 부족해도 이미지는 표시한다 */ }
      }
      return response;
    })().finally(() => plateLoads.delete(url));
    plateLoads.set(url, load);
  }
  return (await load).clone();
}
function cacheFirst(req) {
  return caches.match(req).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)).catch(() => {}); }
    return res;
  }));
}
