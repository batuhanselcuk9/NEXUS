'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/app/providers/AuthProvider';
import { useUpdateUser } from '@/entities/user/api/useUsers';
import { useToast } from '@/components/ui/use-toast';

interface ProfileEditFormData {
  firstName: string;
  lastName: string;
}

export function ProfileEditDialog({ children }: { children: React.ReactNode }) {
  const { user, login } = useAuth();
  const [open, setOpen] = useState(false);
  const { mutate: updateUser, isPending } = useUpdateUser();
  const { toast } = useToast();

  const { register, handleSubmit, formState: { errors } } = useForm<ProfileEditFormData>({
    defaultValues: {
      firstName: user?.firstName || '',
      lastName: user?.lastName || '',
    }
  });

  const onSubmit = (data: ProfileEditFormData) => {
    updateUser(data, {
      onSuccess: (updatedUser) => {
        toast({
          title: 'Başarılı',
          description: 'Profiliniz güncellendi.',
        });
        
        // Normally we might update AuthContext here, 
        // For now, reload window to reflect changes
        window.location.reload();
      },
      onError: () => {
        toast({
          title: 'Hata',
          description: 'Profil güncellenirken bir hata oluştu.',
          variant: 'destructive',
        });
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Profili Düzenle</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="firstName">Ad</Label>
            <Input id="firstName" {...register('firstName', { required: 'Ad gerekli' })} />
            {errors.firstName && <span className="text-xs text-destructive">{errors.firstName.message}</span>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="lastName">Soyad</Label>
            <Input id="lastName" {...register('lastName', { required: 'Soyad gerekli' })} />
            {errors.lastName && <span className="text-xs text-destructive">{errors.lastName.message}</span>}
          </div>
          
          <Button type="submit" className="w-full mt-2" disabled={isPending}>
            {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Kaydet
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
