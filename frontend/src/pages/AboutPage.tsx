import { Link } from "react-router-dom";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-300 px-4 py-10 md:px-8">
      <h1 className="font-logo text-4xl text-primary-end md:text-6xl">PhotoShare</h1>
      <p className="mt-2 font-heading text-xl italic text-primary-end">
        Місце, де кожен кадр має значення
      </p>
      <p className="mt-8 max-w-xl rounded-lg bg-linear-to-r from-primary-start to-primary-end p-4 italic text-white">
        Ми створюємо простір для творчих людей, щоб вони могли ділитися своїми моментами та
        знаходити натхнення.
      </p>

      <div className="mt-10 grid gap-8 md:grid-cols-2">
        <section>
          <h2 className="font-heading text-xl font-bold text-primary-end">Наші цінності</h2>
          <ul className="mt-2 list-inside list-disc text-navy">
            <li>Відкритість</li>
            <li>Безпека</li>
            <li>Повага до контенту</li>
            <li>Якісне збереження фото</li>
          </ul>
        </section>
        <section>
          <h2 className="font-heading text-xl font-bold text-primary-end">Контакти</h2>
          <p className="mt-2 text-navy">Електронна пошта: support@photoshare.com</p>
          <p className="text-navy">Телефон: +380 44 290 16 83</p>
        </section>
      </div>

      <Link
        to="/"
        className="mt-10 flex h-11 w-60 items-center justify-center rounded-lg bg-linear-to-r from-primary-start to-primary-end text-sm font-medium text-white hover:brightness-110"
      >
        Повернутися до світлин
      </Link>
    </div>
  );
}