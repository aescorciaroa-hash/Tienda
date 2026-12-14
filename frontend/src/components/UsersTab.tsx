// Administra al personal
import React, { useState } from 'react';
import { useStore } from '../store';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Trash2, Users, UserPlus, ShieldCheck, AlertCircle, Pencil } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogClose } from '@/components/ui/dialog';
import { User, Role } from '../types';
import { Panel, Field, Pill, StepLabel, IconTile } from '@/components/ui/kit';

export function UsersTab() {
  const { state, addUser, removeUser, updateUser } = useStore();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('employee');
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<User | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);

  const limpiar = () => { setName(''); setUsername(''); setPassword(''); setRole('employee'); setError(''); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !username || !password) {
      setError('Todos los campos son obligatorios');
      return;
    }

    if (state.users.some(u => u.username === username)) {
      setError('El nombre de usuario ya existe');
      return;
    }

    if (!await addUser({
      id: 'u' + Date.now(),
      name,
      username,
      password,
      role
    })) return;

    limpiar();
    setIsAddOpen(false);
  };

  return (
    <div className="grid gap-6">
      <Dialog open={isAddOpen} onOpenChange={(o) => { setIsAddOpen(o); if (!o) limpiar(); }}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <div data-slot="dialog-icon" className="mb-2"><IconTile icon={<UserPlus />} tone="primary" /></div>
            <DialogTitle>Registrar Nuevo Usuario</DialogTitle>
            <DialogDescription>Crea una cuenta para un empleado o un administrador del sistema.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <StepLabel n="1">Datos personales</StepLabel>
            <Field label="Nombre Completo">
              <Input value={name} onChange={e => setName(e.target.value)} required placeholder="Ej. Ana Silva" autoFocus />
            </Field>
            <Field label="Nombre de Usuario">
              <Input value={username} onChange={e => setUsername(e.target.value)} required placeholder="Ej. ana.silva" />
            </Field>
            <StepLabel n="2" className="mt-1">Acceso</StepLabel>
            <Field label="Contraseña">
              <Input type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="••••••••" />
            </Field>
            <Field label="Rol">
              <Select value={role} onValueChange={(val) => setRole(val as Role)} items={{ employee: 'Empleado (Solo POS)', admin: 'Administrador' }}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="employee">Empleado (Solo POS)</SelectItem>
                  <SelectItem value="admin">Administrador</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            {error && (
              <p className="flex items-center gap-2 rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
                <AlertCircle className="size-4 shrink-0" /> {error}
              </p>
            )}
            <DialogFooter className="mt-2">
              <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
              <Button type="submit">Crear Usuario</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Panel
        title="Usuarios Registrados"
        description={`${state.users.length} cuenta(s) con acceso al sistema.`}
        icon={<Users />}
        iconTone="info"
        inlineActions
        actions={
          <Button className="h-11" onClick={() => setIsAddOpen(true)}>
            <UserPlus /> <span className="hidden sm:inline">Nuevo Usuario</span>
          </Button>
        }
        bodyClassName="p-0 sm:p-0"
      >
        <div className="overflow-x-auto border-t border-border">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-6">Nombre</TableHead>
                <TableHead>Usuario</TableHead>
                <TableHead>Rol</TableHead>
                <TableHead className="w-[120px] pr-6 text-center">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {state.users.map(u => (
                <TableRow key={u.id}>
                  <TableCell className="py-4 pl-6">
                    <div className="flex items-center gap-3">
                      <div className={u.role === 'admin'
                        ? 'flex size-10 shrink-0 items-center justify-center rounded-full bg-ink font-heading text-sm font-black text-lime'
                        : 'flex size-10 shrink-0 items-center justify-center rounded-full bg-muted font-heading text-sm font-black text-foreground/80'}>
                        {u.name?.[0]?.toUpperCase()}
                      </div>
                      <span className="text-[15px] font-bold">{u.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="font-medium text-muted-foreground">@{u.username}</TableCell>
                  <TableCell>
                    {u.role === 'admin' ? (
                      <Pill tone="ink"><ShieldCheck /> Administrador</Pill>
                    ) : (
                      <Pill tone="neutral">Empleado</Pill>
                    )}
                  </TableCell>
                  <TableCell className="pr-6 text-center">
                    <div className="flex items-center justify-center gap-1">
                    <Button variant="ghost" size="icon-sm" title="Editar usuario" onClick={() => setEditing(u)}>
                      <Pencil />
                    </Button>
                    {u.id !== state.currentUser?.id ? (
                      <Button variant="destructive" size="icon-sm" onClick={() => {
                        if (window.confirm("¿Eliminar usuario?")) {
                          removeUser(u.id);
                        }
                      }}>
                        <Trash2 />
                      </Button>
                    ) : (
                      <Pill tone="success" className="text-[10px]">Tú</Pill>
                    )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Panel>

      <EditUserDialog
        user={editing}
        isSelf={editing?.id === state.currentUser?.id}
        usernameTaken={(username) => state.users.some(u => u.username === username && u.id !== editing?.id)}
        onClose={() => setEditing(null)}
        onSave={async (u) => { if (await updateUser(u)) setEditing(null); }}
      />
    </div>
  );
}

function EditUserDialog({ user, isSelf, usernameTaken, onClose, onSave }: {
  user: User | null;
  isSelf: boolean;
  usernameTaken: (username: string) => boolean;
  onClose: () => void;
  onSave: (user: User) => void;
}) {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('employee');
  const [error, setError] = useState('');

  React.useEffect(() => {
    if (user) {
      setName(user.name);
      setUsername(user.username);
      setPassword('');
      setRole(user.role);
      setError('');
    }
  }, [user]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!name.trim() || !username.trim()) {
      setError('El nombre y el usuario son obligatorios');
      return;
    }
    if (usernameTaken(username.trim())) {
      setError('El nombre de usuario ya existe');
      return;
    }
    onSave({
      id: user.id,
      name: name.trim(),
      username: username.trim(),
      role,
      // Solo se envía si escribió una nueva; vacía = conservar la actual
      password: password || undefined,
    });
  };

  return (
    <Dialog open={!!user} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <div data-slot="dialog-icon" className="mb-2"><IconTile icon={<Pencil />} tone="primary" /></div>
          <DialogTitle>Editar Usuario</DialogTitle>
          <DialogDescription>Modifica los datos de acceso de {user?.name}.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Nombre Completo">
            <Input value={name} onChange={e => setName(e.target.value)} required />
          </Field>
          <Field label="Nombre de Usuario">
            <Input value={username} onChange={e => setUsername(e.target.value)} required />
          </Field>
          <Field label="Nueva Contraseña" hint="Déjala vacía para conservar la contraseña actual.">
            <Input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" />
          </Field>
          <Field label="Rol" hint={isSelf ? 'No puedes cambiar tu propio rol, para no perder el acceso de administrador.' : undefined}>
            <Select value={role} onValueChange={(val) => setRole(val as Role)} disabled={isSelf} items={{ employee: 'Empleado (Solo POS)', admin: 'Administrador' }}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="employee">Empleado (Solo POS)</SelectItem>
                <SelectItem value="admin">Administrador</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          {error && (
            <p className="flex items-center gap-2 rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
              <AlertCircle className="size-4 shrink-0" /> {error}
            </p>
          )}
          <DialogFooter className="mt-2">
            <DialogClose render={<Button type="button" variant="outline">Cancelar</Button>} />
            <Button type="submit">Guardar Cambios</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
