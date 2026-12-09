import Button from '../components/ui/Button'
import Input from '../components/ui/Input'

export default function WelcomePage() {
  return (
    <div className="mx-auto flex max-w-sm flex-col gap-4 p-8">
      <Input id="u" label="UserName" placeholder="Введіть UserName" />
      <Button>Увійти</Button>
      <Button variant="outline">Назад</Button>
      <Button variant="danger">Видалити</Button>
      <Button disabled>Неактивна</Button>
    </div>
  )
}