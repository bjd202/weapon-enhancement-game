import { useState, useEffect } from 'react';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import { Pickaxe, HandCoins, Sword, Skull, Coins, Trophy, ScrollText } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// --- GAME CONSTANTS ---
type WeaponGrade = '일반' | '희귀' | '전설' | '고대';

interface GradeStats {
  baseAtk: number;
  growth: number;
  baseUpgradeCost: number;
  costMultiplier: number;
  color: string;
  badge: "default" | "secondary" | "destructive" | "outline";
}

const WEAPON_GRADES: Record<WeaponGrade, GradeStats> = {
  '일반': { baseAtk: 10, growth: 2, baseUpgradeCost: 50, costMultiplier: 1.1, color: 'text-slate-400', badge: 'secondary' },
  '희귀': { baseAtk: 30, growth: 5, baseUpgradeCost: 100, costMultiplier: 1.15, color: 'text-blue-400', badge: 'default' },
  '전설': { baseAtk: 100, growth: 15, baseUpgradeCost: 300, costMultiplier: 1.2, color: 'text-yellow-400', badge: 'outline' },
  '고대': { baseAtk: 500, growth: 50, baseUpgradeCost: 1000, costMultiplier: 1.25, color: 'text-red-500', badge: 'destructive' },
};

const STAGES = [
  { level: 1, hp: 100, gold: 50, type: 'normal', name: '슬라임' },
  { level: 2, hp: 250, gold: 100, type: 'normal', name: '고블린' },
  { level: 3, hp: 500, gold: 200, type: 'normal', name: '오크' },
  { level: 4, hp: 1000, gold: 400, type: 'normal', name: '다크 엘프' },
  { level: 5, hp: 3000, gold: 1000, type: 'mid-boss', name: '트롤 대장 (중간 보스)' },
  { level: 6, hp: 5000, gold: 1500, type: 'normal', name: '스켈레톤 전사' },
  { level: 7, hp: 10000, gold: 3000, type: 'normal', name: '고블린 샤먼' },
  { level: 8, hp: 25000, gold: 6000, type: 'normal', name: '데스 나이트' },
  { level: 9, hp: 50000, gold: 15000, type: 'normal', name: '리치' },
  { level: 10, hp: 150000, gold: 50000, type: 'final-boss', name: '마왕 (최종 보스)' },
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
  
  const [workCooldown, setWorkCooldown] = useState(0);
  
  const [gameEnded, setGameEnded] = useState(false);

  // Initialize Game
  useEffect(() => {
    const initGrade = getRandomGrade();
    setGrade(initGrade);
    setMonsterHp(STAGES[0].hp);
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

  if (!grade) return <div className="flex items-center justify-center min-h-screen">Loading...</div>;

  const stats = WEAPON_GRADES[grade];
  const attackPower = stats.baseAtk + (level * stats.growth);
  const upgradeCost = Math.floor(stats.baseUpgradeCost * Math.pow(stats.costMultiplier, level));
  const currentStage = STAGES[stageIndex];
  
  const handleUpgrade = () => {
    if (gold >= upgradeCost) {
      setGold(gold - upgradeCost);
      setLevel(level + 1);
      toast.success(`무기 강화 성공! (+${level + 1})`, {
        description: `공격력이 ${stats.growth} 증가했습니다.`,
      });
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

    setMonsterHp((prev) => {
      const newHp = Math.max(0, prev - attackPower);
      
      // Stage Cleared
      if (newHp === 0) {
        setGold((prevGold) => prevGold + currentStage.gold);
        toast.success(`${currentStage.name} 처치!`, {
          description: `${currentStage.gold} 골드를 획득했습니다.`,
        });

        if (stageIndex + 1 < STAGES.length) {
          const nextStageIndex = stageIndex + 1;
          const nextStage = STAGES[nextStageIndex];
          setStageIndex(nextStageIndex);
          return nextStage.hp; // Reset HP for next monster
        } else {
          setGameEnded(true);
          toast('축하합니다! 게임을 클리어했습니다!', {
            icon: <Trophy className="w-5 h-5 text-yellow-500" />,
            duration: 10000,
          });
          return 0;
        }
      }
      return newHp;
    });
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
          
          <CardHeader className="text-center pb-2">
            <CardTitle className="text-2xl font-black tracking-tight text-neutral-100 flex items-center justify-center gap-2">
              <Skull className={currentStage.type === 'normal' ? 'text-neutral-400' : 'text-red-500'} />
              {currentStage.name}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <div className="flex justify-between text-sm font-medium">
                <span className="text-red-400 font-mono">HP</span>
                <span className="font-mono">{Math.ceil(monsterHp).toLocaleString()} / {currentStage.hp.toLocaleString()}</span>
              </div>
              <Progress value={hpPercentage} className="h-4 bg-neutral-950 border border-neutral-800 [&>div]:bg-red-500 transition-all" />
            </div>

            <div className="flex justify-center py-4">
              <AnimatePresence mode="wait">
                <motion.div
                  key={stageIndex}
                  initial={{ opacity: 0, scale: 0.8, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.8, y: -20 }}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  className="relative group"
                >
                  <Button 
                    size="lg" 
                    className="w-48 h-48 rounded-full bg-neutral-950 border-4 border-neutral-800 shadow-2xl hover:border-neutral-700 hover:scale-105 active:scale-95 transition-all text-neutral-300 hover:text-white"
                    onClick={handleAttack}
                    disabled={gameEnded}
                  >
                    <div className="flex flex-col items-center gap-4">
                      <Sword className="w-16 h-16" strokeWidth={1.5} />
                      <span className="text-xl font-bold tracking-widest">공격</span>
                    </div>
                  </Button>
                  <motion.div 
                    className="absolute inset-0 rounded-full bg-white/10 opacity-0 group-active:opacity-100 transition-opacity"
                    style={{ pointerEvents: 'none' }}
                  />
                </motion.div>
              </AnimatePresence>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Weapon Area */}
          <Card className="border-neutral-800 bg-neutral-900 shadow-lg">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-lg">
                <ScrollText className="w-5 h-5 text-neutral-400" />
                내 무기
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-end gap-3 pb-2 border-b border-neutral-800">
                <h2 className={`text-4xl font-black tracking-tighter ${stats.color}`}>
                  +{level} {grade} 무기
                </h2>
                <Badge variant={stats.badge} className="mb-1">{grade}</Badge>
              </div>
              
              <div className="bg-neutral-950 p-4 rounded-lg border border-neutral-800 space-y-1">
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
                <HandCoins className="w-5 h-5 text-neutral-400" />
                행동
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col h-full justify-center">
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
