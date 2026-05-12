'use client';

import { useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Settings, User, Bell, Globe, Moon, Shield } from 'lucide-react';
import { useTheme } from 'next-themes';
import Link from 'next/link';

export default function SettingsPage() {
  const t = useTranslations('nav');
  const { theme, setTheme } = useTheme();

  const toggleLocale = () => {
    const currentLocale = document.cookie
      .split('; ')
      .find((row) => row.startsWith('NEXT_LOCALE='))
      ?.split('=')[1] || 'tr';
    const newLocale = currentLocale === 'tr' ? 'en' : 'tr';
    document.cookie = `NEXT_LOCALE=${newLocale};path=/;max-age=31536000`;
    window.location.reload();
  };

  const isDark = theme === 'dark';

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Settings className="w-6 h-6 text-primary" />
          {t('settings')}
        </h1>
        <p className="text-muted-foreground mt-1">
          Hesap, bildirim ve uygulama ayarlarını buradan yönetebilirsin.
        </p>
      </motion.div>

      <div className="grid gap-6">
        {/* Profile Settings */}
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="p-6">
            <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <User className="w-5 h-5 text-muted-foreground" />
              Hesap Ayarları
            </h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Profil Bilgileri</Label>
                  <p className="text-sm text-muted-foreground">Ad, soyad ve bio bilgilerini güncelle.</p>
                </div>
                <Button variant="outline" asChild>
                  <Link href="/profile">Profile Git</Link>
                </Button>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Appearance Settings */}
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card className="p-6">
            <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <Moon className="w-5 h-5 text-muted-foreground" />
              Görünüm & Dil
            </h2>
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Karanlık Mod</Label>
                  <p className="text-sm text-muted-foreground">Uygulamanın temasını değiştir.</p>
                </div>
                <Switch 
                  checked={isDark} 
                  onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')} 
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Uygulama Dili</Label>
                  <p className="text-sm text-muted-foreground">Arayüz dilini değiştir (TR/EN).</p>
                </div>
                <Button variant="secondary" onClick={toggleLocale} className="gap-2">
                  <Globe className="w-4 h-4" />
                  Değiştir
                </Button>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Notifications */}
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Card className="p-6">
            <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <Bell className="w-5 h-5 text-muted-foreground" />
              Bildirim Ayarları
            </h2>
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Arkadaşlık İstekleri</Label>
                  <p className="text-sm text-muted-foreground">Yeni bir istek aldığında bildirim gönder.</p>
                </div>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Yeni Mesajlar</Label>
                  <p className="text-sm text-muted-foreground">Sohbet odalarından gelen yeni mesaj bildirimleri.</p>
                </div>
                <Switch defaultChecked />
              </div>
            </div>
          </Card>
        </motion.div>
        
        {/* Privacy */}
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          <Card className="p-6 border-destructive/20">
            <h2 className="text-lg font-semibold flex items-center gap-2 mb-4 text-destructive">
              <Shield className="w-5 h-5" />
              Gizlilik ve Güvenlik
            </h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Gizli Profil</Label>
                  <p className="text-sm text-muted-foreground">Sadece arkadaşların kitaplığını görebilir.</p>
                </div>
                <Switch />
              </div>
            </div>
          </Card>
        </motion.div>

      </div>
    </div>
  );
}
