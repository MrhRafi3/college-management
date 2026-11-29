import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Cpu,
  DraftingCompass,
  GraduationCap,
  MapPin,
  Menu,
  Quote,
  Users,
  Wrench,
  Zap,
} from 'lucide-react';

const departments = [
  {
    name: 'Computer Science',
    icon: Cpu,
    description: 'Explore programming, networks, databases, and software projects.',
    image: 'computer.jpg',
    alt: 'Student working with a computer',
    href: 'https://simt.edu.bd/computer-science/',
  },
  {
    name: 'Civil Engineering',
    icon: Building2,
    description: 'Study surveying, structures, construction, and infrastructure.',
    image: 'civil.jpg',
    alt: 'Architectural plans for a building project',
    href: 'https://simt.edu.bd/diploma-in-civil-engineering/',
  },
  {
    name: 'Electrical',
    icon: Zap,
    description: 'Learn circuits, electrical machines, power systems, and control.',
    image: 'electrical.jpg',
    alt: 'Close view of an electronic circuit board',
    href: 'https://simt.edu.bd/diploma-in-electrical-engineering/',
  },
  {
    name: 'Mechanical',
    icon: Wrench,
    description: 'Build practical knowledge of machines, workshops, and CAD/CAM.',
    image: 'mechanical.jpg',
    alt: 'Engineering work in a technical workshop',
    href: 'https://simt.edu.bd/diploma-in-mechanical-engineering/',
  },
  {
    name: 'Architecture',
    icon: DraftingCompass,
    description: 'Bring ideas to life through drafting, design, and spatial thinking.',
    image: 'architecture.jpg',
    alt: 'Modern building with a geometric facade',
    href: 'https://simt.edu.bd/diploma-in-architecture-engineering/',
  },
  {
    name: 'Automobile',
    icon: BriefcaseBusiness,
    description: 'Understand vehicle systems, maintenance, and automotive technology.',
    image: 'automobile.jpg',
    alt: 'Automobile ready for inspection and maintenance',
    href: 'https://simt.edu.bd/diploma-in-automobile-engineering/',
  },
];

const stories = [
  {
    date: '24 AUG 2025',
    title: 'A new chapter in international technical education',
    category: 'International partnership',
    href: 'https://simt.edu.bd/simt-hasc-%E0%A6%86%E0%A6%A8%E0%A7%8D%E0%A6%A4%E0%A6%B0%E0%A7%8D%E0%A6%9C%E0%A6%BE%E0%A6%A4%E0%A6%BF%E0%A6%95-%E0%A6%95%E0%A6%BE%E0%A6%B0%E0%A6%BF%E0%A6%97%E0%A6%B0%E0%A6%BF-%E0%A6%B6%E0%A6%BF/',
  },
  {
    date: 'CAMPUS LIFE',
    title: 'Learning that reaches beyond the classroom',
    category: 'Student community',
    href: 'https://simt.edu.bd/',
  },
  {
    date: 'CAREER & PLACEMENT',
    title: 'From practical skills to meaningful work',
    category: 'Career support',
    href: 'https://simt.edu.bd/',
  },
];

function Wordmark() {
  return (
    <Link href="/" className="flex min-w-0 items-center gap-3" aria-label="SAIC Campus home">
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#65783d] text-white">
        <GraduationCap size={23} strokeWidth={1.8} aria-hidden="true" />
      </span>
      <span className="min-w-0 leading-tight">
        <span className="block text-sm font-bold tracking-[.13em] text-[#473c33]">SAIC</span>
        <span className="block text-[10px] tracking-[.13em] text-[#756b61]">CAMPUS</span>
      </span>
    </Link>
  );
}

function NavLinks({ mobile = false }: { mobile?: boolean }) {
  return (
    <>
      <a href="#story" className={mobile ? 'landing-mobile-link' : 'landing-nav-link'}>
        Our story
      </a>
      <a href="#programs" className={mobile ? 'landing-mobile-link' : 'landing-nav-link'}>
        Programs
      </a>
      <a href="#campus" className={mobile ? 'landing-mobile-link' : 'landing-nav-link'}>
        Campus life
      </a>
      <a href="#news" className={mobile ? 'landing-mobile-link' : 'landing-nav-link'}>
        News
      </a>
    </>
  );
}

export default function HomePage() {
  return (
    <main className="overflow-hidden bg-[#fbf8ed] text-[#473c33]">
      <div className="bg-[#473c33] px-4 py-2 text-center text-[11px] font-medium tracking-wide text-white sm:text-xs">
        ADMISSIONS OPEN · 4-YEAR DIPLOMA IN ENGINEERING · SESSION 2026–2027
        <a
          href="https://simt.edu.bd/online-admission/"
          className="ml-2 inline-flex items-center gap-1 font-semibold text-[#fec868] underline underline-offset-2"
        >
          Apply online <ArrowUpRight size={13} aria-hidden="true" />
        </a>
      </div>

      <header className="relative z-20 border-b border-[#473c33]/10 bg-[#fbf8ed]">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-4 sm:px-8">
          <Wordmark />
          <nav aria-label="Main navigation" className="hidden items-center gap-8 md:flex">
            <NavLinks />
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link href="/login" className="landing-signin">
              Campus sign in <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
            <a
              href="https://simt.edu.bd/online-admission/"
              className="landing-apply hidden sm:inline-flex"
            >
              Apply now <ArrowRight size={15} aria-hidden="true" />
            </a>
            <details className="landing-menu md:hidden">
              <summary aria-label="Open navigation menu">
                <Menu size={21} aria-hidden="true" />
              </summary>
              <nav aria-label="Mobile navigation" className="landing-menu-panel">
                <NavLinks mobile />
                <Link href="/login" className="landing-mobile-cta">
                  Campus sign in <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
                <a
                  href="https://simt.edu.bd/online-admission/"
                  className="landing-mobile-cta landing-mobile-apply"
                >
                  Apply now <ArrowRight size={15} aria-hidden="true" />
                </a>
              </nav>
            </details>
          </div>
        </div>
      </header>

      <section className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pb-16 pt-12 sm:px-8 sm:pb-20 sm:pt-16 lg:grid-cols-[.94fr_1.06fr] lg:gap-12 lg:pb-24 lg:pt-20">
        <div className="relative z-10 max-w-2xl">
          <p className="mb-6 inline-flex items-center gap-2 text-[11px] font-bold tracking-[.2em] text-[#65783d] sm:text-xs">
            <span className="h-px w-8 bg-[#8d9f5e]" /> SAIC INSTITUTE OF MANAGEMENT &amp; TECHNOLOGY
          </p>
          <h1 className="max-w-[680px] text-[clamp(2.7rem,7vw,5.8rem)] leading-[.98] font-semibold tracking-[-.065em] text-[#473c33]">
            Learn by doing.
            <br />
            <span className="font-serif font-normal italic text-[#65783d]">Lead by making.</span>
          </h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-[#665b50] sm:mt-7 sm:text-lg sm:leading-8">
            A practical education for curious minds and capable hands. Find your field, build real
            skills, and make your next step count.
          </p>
          <div className="mt-8 flex flex-col gap-3 min-[420px]:flex-row">
            <a href="https://simt.edu.bd/online-admission/" className="landing-primary-cta">
              Explore admission <ArrowRight size={17} aria-hidden="true" />
            </a>
            <a href="#programs" className="landing-secondary-cta">
              Discover our programs <ArrowDownRight size={17} aria-hidden="true" />
            </a>
          </div>
          <div className="mt-9 flex items-center gap-3 text-xs text-[#756b61] sm:mt-12 sm:text-sm">
            <span className="grid size-8 place-items-center rounded-full bg-[#e8eddc] text-[#65783d]">
              <MapPin size={15} aria-hidden="true" />
            </span>
            Mirpur-14, Dhaka · Established 2002
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[640px] lg:ml-auto">
          <div className="absolute -right-6 -top-6 h-36 w-36 rounded-full bg-[#fec868]/35 blur-3xl sm:-right-10 sm:-top-9 sm:h-52 sm:w-52" />
          <div className="relative aspect-[1.03/1] overflow-hidden rounded-[2rem] bg-[#dfe5d1] sm:rounded-[2.5rem]">
            <Image
              src="https://simt.edu.bd/wp-content/uploads/2026/09/student-hero-image-.webp"
              alt="Students at SAIC Institute of Management and Technology"
              fill
              priority
              unoptimized
              sizes="(max-width: 1024px) 100vw, 52vw"
              className="object-cover object-center"
            />
            <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#263322]/65 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4 text-white sm:bottom-7 sm:left-7 sm:right-7">
              <div>
                <p className="text-[10px] font-semibold tracking-[.2em] text-white/80">
                  A PLACE TO BEGIN
                </p>
                <p className="mt-1 text-lg font-medium sm:text-2xl">
                  Your future takes shape here.
                </p>
              </div>
              <span className="grid size-11 shrink-0 place-items-center rounded-full border border-white/45 bg-white/10 backdrop-blur">
                <ArrowUpRight size={19} aria-hidden="true" />
              </span>
            </div>
          </div>
          <div className="absolute -bottom-5 left-3 flex items-center gap-3 rounded-2xl border border-[#473c33]/5 bg-[#fffdf7] px-4 py-3 shadow-[0_14px_40px_rgba(71,60,51,.12)] sm:-left-6 sm:bottom-9 sm:px-5 sm:py-4">
            <span className="grid size-10 place-items-center rounded-xl bg-[#e8eddc] text-[#65783d]">
              <Users size={19} aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-bold">A community that builds</span>
              <span className="mt-0.5 block text-xs text-[#756b61]">Skills for the real world</span>
            </span>
          </div>
          <span className="absolute -right-2 top-5 hidden size-12 place-items-center rounded-2xl bg-[#fec868] text-[#473c33] shadow-lg sm:grid">
            <BookOpen size={20} aria-hidden="true" />
          </span>
        </div>
      </section>

      <section aria-label="At a glance" className="border-y border-[#473c33]/10 bg-[#f3f0e6]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-y divide-[#473c33]/10 px-4 sm:px-8 md:grid-cols-4 md:divide-y-0">
          {[
            ['2002', 'Year established'],
            ['15,000+', 'Students'],
            ['14,000+', 'Alumni'],
            ['50+', 'Faculty members'],
          ].map(([value, label]) => (
            <div key={label} className="px-4 py-5 sm:px-8 sm:py-7 md:py-8">
              <p className="text-2xl font-semibold tracking-[-.04em] text-[#65783d] sm:text-3xl">
                {value}
              </p>
              <p className="mt-1 text-[11px] text-[#756b61] sm:text-sm">{label}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="story" className="scroll-mt-24 px-4 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-9 md:grid-cols-[.72fr_1.28fr] md:gap-16">
          <div>
            <p className="landing-eyebrow">THE SAIC APPROACH</p>
            <h2 className="landing-section-title mt-4">
              Education with
              <br />
              <span className="font-serif font-normal italic text-[#65783d]">
                purpose in practice.
              </span>
            </h2>
          </div>
          <div className="max-w-2xl md:pt-7">
            <p className="text-base leading-7 text-[#665b50] sm:text-lg sm:leading-8">
              Since 2002, SAIC has brought technical education closer to the work students want to
              do. Our classrooms connect ideas to hands-on learning, supportive faculty, and a
              community built around possibility.
            </p>
            <a
              href="https://simt.edu.bd/"
              className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#65783d] hover:gap-3"
            >
              Get to know SAIC <ArrowRight size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      <section id="programs" className="scroll-mt-24 bg-[#f3f0e6] px-4 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="landing-eyebrow">FIND YOUR FIELD</p>
              <h2 className="landing-section-title mt-3">
                Make a future
                <br className="hidden sm:block" /> in what moves you.
              </h2>
            </div>
            <a
              href="https://simt.edu.bd/"
              className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#65783d]"
            >
              See all departments <ArrowRight size={16} aria-hidden="true" />
            </a>
          </div>
          <div className="mt-8 grid gap-3 sm:mt-12 sm:grid-cols-2 lg:grid-cols-3">
            {departments.map(({ name, icon: Icon, description, image, alt, href }, index) => (
              <a
                href={href}
                key={name}
                className="group overflow-hidden rounded-2xl border border-[#473c33]/10 bg-[#fffdf7] transition-colors hover:border-[#8d9f5e]/70"
              >
                <span className="relative block aspect-[16/9] overflow-hidden bg-[#e8eddc]">
                  <Image
                    src={`/images/departments/${image}`}
                    alt={alt}
                    fill
                    unoptimized
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <span className="absolute right-3 top-3 grid size-10 place-items-center rounded-xl bg-[#fffdf7]/90 text-[#65783d] shadow-sm backdrop-blur">
                    <Icon size={19} strokeWidth={1.7} aria-hidden="true" />
                  </span>
                </span>
                <span className="block p-5 sm:p-6">
                  <span className="flex items-center justify-between gap-3">
                    <span className="text-base font-semibold">{name}</span>
                    <span className="text-[10px] tracking-[.14em] text-[#a49a8d]">
                      0{index + 1}
                    </span>
                  </span>
                  <span className="mt-2 block min-h-[42px] text-sm leading-5 text-[#756b61]">
                    {description}
                  </span>
                  <span className="mt-4 inline-flex min-h-11 items-center gap-2 text-xs font-semibold text-[#65783d]">
                    Explore department <ArrowRight size={14} aria-hidden="true" />
                  </span>
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section id="campus" className="scroll-mt-24 px-4 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto grid max-w-7xl overflow-hidden rounded-[2rem] bg-[#65783d] text-white md:grid-cols-[1.05fr_.95fr] sm:rounded-[2.5rem]">
          <div className="p-6 sm:p-10 lg:p-14">
            <p className="text-[11px] font-bold tracking-[.2em] text-[#e2e9d3]">
              BEYOND THE CLASSROOM
            </p>
            <h2 className="mt-4 max-w-xl text-3xl leading-tight font-semibold tracking-[-.04em] sm:text-5xl">
              A campus is more than a place to study.
            </h2>
            <p className="mt-5 max-w-lg text-sm leading-7 text-white/80 sm:text-base">
              It is where you find your people, discover what you can do, and turn lessons into
              confidence. Step into the workshops, clubs, events, and opportunities that make campus
              life your own.
            </p>
            <a
              href="https://simt.edu.bd/"
              className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-full bg-[#fbf8ed] px-5 text-sm font-semibold text-[#473c33] hover:bg-white"
            >
              Explore campus life <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </div>
          <div className="relative min-h-[240px] overflow-hidden bg-[#8d9f5e] sm:min-h-[340px]">
            <Image
              src="https://simt.edu.bd/wp-content/uploads/2026/09/student-hero-image-.webp"
              alt="Students learning together at SAIC"
              fill
              unoptimized
              sizes="(max-width: 768px) 100vw, 48vw"
              className="object-cover opacity-85 mix-blend-luminosity"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#65783d]/25 via-transparent to-[#473c33]/15" />
            <div className="absolute bottom-5 left-5 flex items-center gap-2 rounded-full bg-[#fbf8ed]/90 px-4 py-2 text-xs font-semibold text-[#473c33] backdrop-blur sm:bottom-8 sm:left-8">
              <CalendarDays size={15} aria-hidden="true" /> Learn. Make. Belong.
            </div>
          </div>
        </div>
      </section>

      <section id="news" className="scroll-mt-24 bg-[#f3f0e6] px-4 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="landing-eyebrow">WHAT’S HAPPENING</p>
              <h2 className="landing-section-title mt-3">Stories from SAIC.</h2>
            </div>
            <a
              href="https://simt.edu.bd/"
              className="hidden min-h-11 items-center gap-2 text-sm font-semibold text-[#65783d] sm:inline-flex"
            >
              All news <ArrowRight size={16} aria-hidden="true" />
            </a>
          </div>
          <div className="mt-8 grid gap-4 md:mt-12 md:grid-cols-3">
            {stories.map((story, index) => (
              <a
                href={story.href}
                key={story.title}
                className="group flex min-h-[235px] flex-col rounded-2xl border border-[#473c33]/10 bg-[#fffdf7] p-5 transition-colors hover:border-[#8d9f5e]/70 sm:min-h-[270px] sm:p-7"
              >
                <span
                  className={`mb-8 grid size-11 place-items-center rounded-xl ${index === 0 ? 'bg-[#e8eddc] text-[#65783d]' : index === 1 ? 'bg-[#f9e8be] text-[#8c6522]' : 'bg-[#e9ded3] text-[#755644]'}`}
                >
                  <Quote size={18} aria-hidden="true" />
                </span>
                <span className="text-[10px] font-bold tracking-[.16em] text-[#8d9f5e]">
                  {story.date}
                </span>
                <span className="mt-2 text-lg leading-snug font-semibold tracking-[-.02em]">
                  {story.title}
                </span>
                <span className="mt-auto flex items-center justify-between pt-6 text-xs text-[#756b61]">
                  <span>{story.category}</span>
                  <ArrowUpRight
                    size={16}
                    className="text-[#65783d] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto flex max-w-7xl flex-col gap-7 rounded-[2rem] bg-[#473c33] px-6 py-9 text-white sm:rounded-[2.5rem] sm:px-10 sm:py-12 lg:flex-row lg:items-center lg:justify-between lg:px-14">
          <div>
            <p className="text-[11px] font-bold tracking-[.2em] text-[#d6dfc5]">
              YOUR NEXT CHAPTER STARTS HERE
            </p>
            <h2 className="mt-3 max-w-2xl text-3xl leading-tight font-semibold tracking-[-.04em] sm:text-4xl">
              Bring your curiosity. We’ll help you build the rest.
            </h2>
          </div>
          <a
            href="https://simt.edu.bd/online-admission/"
            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-[#fec868] px-6 text-sm font-bold text-[#473c33] hover:bg-[#ffd581]"
          >
            Start your application <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
      </section>

      <footer className="border-t border-[#473c33]/10 px-4 pb-8 pt-8 sm:px-8 sm:pt-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Wordmark />
            <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-[#756b61]">
              <MapPin size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
              M/3, Mirpur-14, Dhaka-1216, Bangladesh
            </p>
            <a
              href="tel:01936005818"
              className="mt-1 inline-block min-h-9 text-xs leading-9 text-[#756b61]"
            >
              01936-005818 · 01936-005816
            </a>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#756b61]">
            <a href="https://simt.edu.bd/" className="hover:text-[#65783d]">
              Official website
            </a>
            <a href="mailto:simt.dhaka@gmail.com" className="hover:text-[#65783d]">
              Email SAIC
            </a>
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center gap-1 font-semibold text-[#65783d]"
            >
              Campus sign in <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div className="mx-auto mt-7 max-w-7xl border-t border-[#473c33]/10 pt-5 text-[10px] text-[#8a7f73] sm:text-xs">
          © {new Date().getFullYear()} SAIC Institute of Management &amp; Technology
        </div>
      </footer>
    </main>
  );
}
