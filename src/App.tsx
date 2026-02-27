import { useState, useEffect } from 'react';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import { Pickaxe, HandCoins, Sword, Skull, Coins, Trophy, ScrollText } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// --- IMPORT IMAGES ---
const weaponImages1 = import.meta.glob('@/assets/image/weapons/Iicon_32_*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const weaponImages2 = import.meta.glob('@/assets/image/weapons/icon_32_2_*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

const playerImages = import.meta.glob('@/assets/image/player/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

// Map monster images by folder
const monsterFolders = ['Black_grouse', 'Boar', 'Deer', 'Fox', 'Hare'];
const monsterIdleImages = monsterFolders.map(folder => {
  const imgs = import.meta.glob('@/assets/image/monster/*/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
  const key = Object.keys(imgs).find(k => k.includes(`/${folder}/`) && k.toLowerCase().includes('idle'));
  return key ? imgs[key] : '';
});

// Helper arrays
const weaponsNormal = Object.values(weaponImages1).slice(0, 10);
const weaponsRare = Object.values(weaponImages1).slice(10, 40);
const weaponsLegendary = Object.values(weaponImages2).slice(0, 15);
const weaponsAncient = Object.values(weaponImages2).slice(15, 30);

// --- GAME CONSTANTS ---
type WeaponGrade = '일반' | '희귀' | '전설' | '고대';

interface GradeStats {
  baseAtk: number;
  growth: number;
  baseUpgradeCost: number;
  costMultiplier: number;
  color: string;
  badge: "default" | "secondary" | "destructive" | "outline";
  images: string[];
}

const WEAPON_GRADES: Record<WeaponGrade, GradeStats> = {
  '일반': { baseAtk: 10, growth: 2, baseUpgradeCost: 50, costMultiplier: 1.1, color: 'text-slate-400', badge: 'secondary', images: weaponsNormal },
  '희귀': { baseAtk: 30, growth: 5, baseUpgradeCost: 100, costMultiplier: 1.15, color: 'text-blue-400', badge: 'default', images: weaponsRare },
  '전설': { baseAtk: 100, growth: 15, baseUpgradeCost: 300, costMultiplier: 1.2, color: 'text-yellow-400', badge: 'outline', images: weaponsLegendary },
  '고대': { baseAtk: 500, growth: 50, baseUpgradeCost: 1000, costMultiplier: 1.25, color: 'text-red-500', badge: 'destructive', images: weaponsAncient },
};

const STAGES = [
  { level: 1, hp: 100, atk: 5, goldRange: [30, 70], type: 'normal', name: '슬라임' },
  { level: 2, hp: 250, atk: 12, goldRange: [80, 150], type: 'normal', name: '고블린' },
  { level: 3, hp: 500, atk: 25, goldRange: [150, 300], type: 'normal', name: '오크' },
  { level: 4, hp: 1000, atk: 50, goldRange: [300, 600], type: 'normal', name: '다크 엘프' },
  { level: 5, hp: 3000, atk: 120, goldRange: [800, 1500], type: 'mid-boss', name: '트롤 대장 (중간 보스)' },
  { level: 6, hp: 5000, atk: 250, goldRange: [1200, 2000], type: 'normal', name: '스켈레톤 전사' },
  { level: 7, hp: 10000, atk: 500, goldRange: [2500, 4000], type: 'normal', name: '고블린 샤먼' },
  { level: 8, hp: 25000, atk: 1200, goldRange: [5000, 8000], type: 'normal', name: '데스 나이트' },
  { level: 9, hp: 50000, atk: 2500, goldRange: [12000, 20000], type: 'normal', name: '리치' },
  { level: 10, hp: 150000, atk: 5000, goldRange: [40000, 60000], type: 'final-boss', name: '마왕 (최종 보스)' },
];

const WORK_COOLDOWN = 60; // seconds

function getRandomGrade(): WeaponGrade {
  const rand = Math.random();
  if (rand < 0.6) return '일반'; // 60%
  if (rand < 0.85) return '희귀'; // 25%
  if (rand < 0.97) return '전설'; // 12%
  return '고대'; // 3%
}

export default function App() {
  const [grade, setGrade] = useState<WeaponGrade | null>(null);
  const [level, setLevel] = useState(0);
  const [gold, setGold] = useState(0);
  
  const [stageIndex, setStageIndex] = useState(0);
  const [monsterHp, setMonsterHp] = useState(0);
  const [playerHp, setPlayerHp] = useState(100);
  
  const [workCooldown, setWorkCooldown] = useState(0);
  
  const [gameEnded, setGameEnded] = useState(false);
  
  // Animation States
  const [playerState, setPlayerState] = useState<'idle' | 'attack' | 'hurt'>('idle');
  const [monsterState, setMonsterState] = useState<'idle' | 'hurt'>('idle');

  const stats = grade ? WEAPON_GRADES[grade] : null;
  const attackPower = stats ? stats.baseAtk + (level * stats.growth) : 0;
  const upgradeCost = stats ? Math.floor(stats.baseUpgradeCost * Math.pow(stats.costMultiplier, level)) : 0;
  const playerMaxHp = 100 + (level * 50);
  const currentStage = STAGES[stageIndex];

  // Initialize Game
  useEffect(() => {
    const initGrade = getRandomGrade();
    setGrade(initGrade);
    setMonsterHp(STAGES[0].hp);
    setPlayerHp(100);
  }, []);

  // Work Cooldown Timer
  useEffect(() => {
    if (workCooldown > 0) {
      const timer = setInterval(() => {
        setWorkCooldown((prev) => prev - 1);
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [workCooldown]);

  if (!grade || !stats) return <div className="flex items-center justify-center min-h-screen">Loading...</div>;

  const handleUpgrade = () => {
    if (gold >= upgradeCost) {
      setGold(gold - upgradeCost);
      const rand = Math.random();
      
      if (rand < 0.6) { // 60% Success
        setLevel(level + 1);
        toast.success(`무기 강화 성공! (+${level + 1})`, {
          description: `공격력이 ${stats.growth} 증가했습니다.`,
        });
      } else if (rand < 0.9) { // 30% Maintain
        toast('무기 강화 유지', {
          description: '강화 수치가 변하지 않았습니다.',
        });
      } else { // 10% Fail
        if (level > 0) {
          setLevel(level - 1);
          toast.error(`무기 강화 실패... (+${level - 1})`, {
            description: `공격력이 감소했습니다.`,
          });
        } else {
          toast('무기 강화 유지', {
            description: '최하 단계이므로 수치가 유지되었습니다.',
          });
        }
      }
    } else {
      toast.error('골드가 부족합니다.');
    }
  };

  const handleWork = () => {
    if (workCooldown > 0) return;
    const earnedGold = 100 + (stageIndex * 20);
    setGold(gold + earnedGold);
    setWorkCooldown(WORK_COOLDOWN);
    toast.info(`아르바이트 완료!`, {
      description: `${earnedGold} 골드를 벌었습니다.`,
    });
  };

  const handleAttack = () => {
    if (gameEnded) return;

    // Trigger player attack animation
    setPlayerState('attack');
    setTimeout(() => {
      // Monster hit
      setMonsterState('hurt');
      setTimeout(() => setMonsterState('idle'), 300);

      const nextMonsterHp = Math.max(0, monsterHp - attackPower);
      
      // Stage Cleared
      if (nextMonsterHp === 0) {
        setPlayerState('idle'); // revert attack state
        const [minGold, maxGold] = currentStage.goldRange;
        const earnedGold = Math.floor(Math.random() * (maxGold - minGold + 1)) + minGold;
        
        setGold((prevGold) => prevGold + earnedGold);
        toast.success(`${currentStage.name} 처치!`, {
          description: `${earnedGold} 골드를 획득했습니다.`,
        });

        if (stageIndex + 1 < STAGES.length) {
          const nextStageIndex = stageIndex + 1;
          setStageIndex(nextStageIndex);
          setMonsterHp(STAGES[nextStageIndex].hp);
          setPlayerHp(playerMaxHp); // Full heal on complete
        } else {
          setGameEnded(true);
          setMonsterHp(0);
          toast('축하합니다! 게임을 클리어했습니다!', {
            icon: <Trophy className="w-5 h-5 text-yellow-500" />,
            duration: 10000,
          });
        }
      } else {
        // Monster counterattack -> Player hurt
        const nextPlayerHp = Math.max(0, playerHp - currentStage.atk);
        
        setTimeout(() => {
          setPlayerState('hurt'); // monster retaliates
          setTimeout(() => setPlayerState('idle'), 300);
          
          if (nextPlayerHp === 0) {
            toast.error('전투 패배...', {
              description: '체력이 0이 되어 현재 스테이지에 재도전합니다.',
            });
            setPlayerHp(playerMaxHp);
            setMonsterHp(currentStage.hp); // Reset monster HP
          } else {
            setPlayerHp(nextPlayerHp);
            setMonsterHp(nextMonsterHp);
          }
        }, 500); // 0.5s delay for counterattack
      }
    }, 200); // Player hits monster after 0.2s
  };

  const hpPercentage = (monsterHp / currentStage.hp) * 100;

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-50 p-4 font-sans selection:bg-neutral-800">
      <Toaster theme="dark" position="top-center" />
      
      <div className="max-w-2xl mx-auto space-y-6 md:mt-10">
        {/* Header Section */}
        <header className="flex flex-col md:flex-row gap-4 items-center justify-between p-4 bg-neutral-900 border border-neutral-800 rounded-xl shadow-lg">
          <div className="flex items-center gap-2">
            <Trophy className="w-6 h-6 text-yellow-500" />
            <h1 className="text-xl font-bold">STAGE {currentStage.level} / 10</h1>
          </div>
          <div className="flex items-center gap-2 bg-neutral-950 px-4 py-2 rounded-lg border border-neutral-800">
            <Coins className="w-5 h-5 text-yellow-400" />
            <span className="font-mono text-lg font-bold">{gold.toLocaleString()} G</span>
          </div>
        </header>

        {/* Combat Area */}
        <Card className="border-neutral-800 bg-neutral-900 shadow-xl overflow-hidden relative">
          {currentStage.type === 'mid-boss' && <div className="absolute top-0 left-0 w-full h-1 bg-purple-500" />}
          {currentStage.type === 'final-boss' && <div className="absolute top-0 left-0 w-full h-1 bg-red-600" />}
          
          <CardHeader className="text-center pb-2 border-b border-neutral-800/50">
            <CardTitle className="text-xl font-bold tracking-tight text-neutral-100 flex items-center justify-center gap-2">
              <Sword className="text-neutral-500 w-5 h-5" />
              전투
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="flex flex-row items-center justify-between min-h-[220px]">
              
              {/* Player Side */}
              <div className="flex flex-col items-center w-1/3 space-y-4">
                <div className="w-full">
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span className="text-green-400">나</span>
                    <span>{playerHp} / {playerMaxHp}</span>
                  </div>
                  <Progress value={(playerHp / playerMaxHp) * 100} className="h-3 bg-neutral-950 border border-neutral-800 [&>div]:bg-green-500 transition-all" />
                </div>
                
                <motion.div
                  animate={{ 
                    x: playerState === 'attack' ? 40 : 0, 
                    opacity: playerState === 'hurt' ? [1, 0.3, 1, 0.3, 1] : 1 
                  }}
                  transition={{ duration: 0.2 }}
                  className="w-32 h-32 flex items-center justify-center"
                >
                  <img 
                    src={
                      playerState === 'attack' ? Object.values(playerImages).find(p => p.toLowerCase().includes('attack')) : 
                      playerState === 'hurt' ? Object.values(playerImages).find(p => p.toLowerCase().includes('hurt')) : 
                      Object.values(playerImages).find(p => p.toLowerCase().includes('idle'))
                    } 
                    alt="Player" 
                    className="w-full h-full object-contain drop-shadow-[0_0_10px_rgba(255,255,255,0.1)] scale-150 transform-gpu"
                  />
                </motion.div>
              </div>

              {/* Center VS */}
              <div className="text-2xl font-black italic text-neutral-800 opacity-50 px-4">
                VS
              </div>

              {/* Monster Side */}
              <div className="flex flex-col items-center w-1/3 space-y-4">
                <div className="w-full">
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span className="text-red-400">{currentStage.name}</span>
                    <span>{Math.ceil(monsterHp)} / {currentStage.hp}</span>
                  </div>
                  <Progress value={hpPercentage} className="h-3 bg-neutral-950 border border-neutral-800 [&>div]:bg-red-500 transition-all" />
                </div>
                
                <motion.div
                  animate={{ 
                    opacity: monsterState === 'hurt' ? [1, 0, 1, 0, 1] : 1,
                    scale: currentStage.type.includes('boss') ? 1.5 : 1
                  }}
                  transition={{ duration: 0.3 }}
                  className={`w-32 h-32 flex items-center justify-center ${currentStage.type.includes('boss') ? 'invert hue-rotate-180 brightness-150' : ''}`}
                >
                  {monsterIdleImages[stageIndex % 5] ? (
                    <img 
                      src={monsterIdleImages[stageIndex % 5]} 
                      alt="Monster" 
                      className="w-full h-full object-contain drop-shadow-[0_0_10px_rgba(255,0,0,0.2)]"
                    />
                  ) : <Skull className="w-16 h-16 text-neutral-600" />}
                </motion.div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Weapon Area */}
          <Card className="border-neutral-800 bg-neutral-900 shadow-lg relative overflow-hidden flex flex-col justify-between">
            <div className="absolute top-0 left-0 w-full h-1 bg-green-500" />
            <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="flex items-center gap-2 text-lg">
                <ScrollText className="w-5 h-5 text-neutral-400" />
                내 무기 정보
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col items-center justify-center p-4 bg-neutral-950 rounded-lg border border-neutral-800 border-dashed">
                {stats.images && stats.images.length > 0 ? (
                  <img 
                    src={stats.images[Math.min(Math.floor(level / 10), stats.images.length - 1)]} 
                    alt="Weapon Icon" 
                    className={`w-24 h-24 object-contain pixelated drop-shadow-[0_0_15px_rgba(255,255,255,0.15)]`} 
                  />
                ) : (
                  <Sword className="w-24 h-24 text-neutral-600" />
                )}
              </div>
              
              <div className="flex flex-col items-center text-center gap-1">
                <Badge variant={stats.badge} className="mb-2">{grade}</Badge>
                <h2 className={`text-2xl font-black tracking-tighter ${stats.color}`}>
                  +{level} {grade} 무기
                </h2>
                <div className="text-sm text-neutral-400">공격력 (ATK)</div>
                <div className="text-3xl font-mono font-bold text-white">
                  {attackPower.toLocaleString()}
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button 
                className="w-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-900/20"
                onClick={handleUpgrade}
                disabled={gold < upgradeCost}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="flex items-center gap-2 font-bold">
                    <Pickaxe className="w-4 h-4" />
                    강화하기
                  </span>
                  <span className="font-mono bg-blue-950/50 px-2 py-1 rounded-md border border-blue-500/30">
                    {upgradeCost.toLocaleString()} G
                  </span>
                </div>
              </Button>
            </CardFooter>
          </Card>

          {/* Action Area */}
          <Card className="border-neutral-800 bg-neutral-900 shadow-lg flex flex-col justify-between">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Sword className="w-5 h-5 text-neutral-400" />
                공격 액션
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col h-full justify-center space-y-6">
              <div className="flex justify-center flex-1 items-center">
                <AnimatePresence mode="wait">
                  <motion.div
                    key="attack-btn"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="relative group"
                  >
                    <Button 
                      size="lg" 
                      className={`w-40 h-40 rounded-full border-4 shadow-2xl transition-all ${playerState === 'attack' ? 'bg-neutral-800 border-neutral-600 scale-95' : 'bg-neutral-950 border-neutral-800 text-neutral-300 hover:text-white hover:border-neutral-700'}`}
                      onClick={handleAttack}
                      disabled={gameEnded || playerState !== 'idle'}
                    >
                      <div className="flex flex-col items-center gap-3">
                        <Sword className={`w-12 h-12 ${playerState === 'attack' ? 'text-red-500' : ''}`} strokeWidth={1.5} />
                        <span className="text-lg font-bold tracking-widest">때리기</span>
                      </div>
                    </Button>
                  </motion.div>
                </AnimatePresence>
              </div>
              <p className="text-neutral-400 text-sm mb-4">
                강화 비용이 부족하다면 아르바이트를 통해 골드를 획득하세요.
              </p>
              <Button 
                variant={workCooldown > 0 ? "outline" : "default"}
                size="lg"
                className={`w-full h-16 text-lg font-bold border-neutral-700 ${workCooldown === 0 ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-900/20' : 'bg-neutral-950 text-neutral-500 cursor-not-allowed'}`}
                onClick={handleWork}
                disabled={workCooldown > 0}
              >
                {workCooldown > 0 ? (
                  <span className="font-mono">쿨타임: {workCooldown}초</span>
                ) : (
                  <span className="flex items-center gap-2">
                    <HandCoins className="w-5 h-5" />
                    아르바이트 {100 + (stageIndex * 20)} G
                  </span>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  );
}
