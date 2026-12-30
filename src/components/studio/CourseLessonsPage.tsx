import { ArrowLeft, ArrowRight } from 'lucide-react';
import { getCourseBySlug } from '@/data/courses';
import { CourseCover } from '@/components/studio/CourseCovers';
import { BrandMark } from '@/components/studio/BrandMark';
import { ThemeToggle } from '@/components/studio/ThemeToggle';
import { withBase } from '@/lib/url';

export function CourseLessonsPage({ slug }: { slug: string }) {
  const course = getCourseBySlug(slug);

  return (
    <div className="pl-catalog-shell">
      <header className="pl-topbar pl-topbar--sticky" style={{ gridTemplateColumns: '1fr auto' }}>
        <div className="pl-topbar-left">
          <a href={withBase('/')} className="pl-brand-mark">
            <BrandMark size={26} />
            <span>VectorLab</span>
          </a>
          <span className="pl-topbar-sep" aria-hidden="true" />
          <div className="pl-scope-pill">
            <a className="pl-scope-back" href={withBase('/')}>
              <ArrowLeft size={12.5} />
              <span>全部课程</span>
            </a>
            <span className="pl-scope-slash" aria-hidden="true">
              /
            </span>
            <span className="pl-scope-cur">{course.title}</span>
          </div>
        </div>
        <div className="pl-topbar-right">
          <ThemeToggle />
        </div>
      </header>

      <div className="ak-hero-grid pl-catalog-grid-bg" aria-hidden="true" />

      <main className="pl-catalog-wrap">
        <div className="pl-catalog-head">
          <h1 className="pl-catalog-title">{course.title}</h1>
          <p className="pl-catalog-sub">{course.desc}</p>
        </div>

        <section className="pl-catalog-grid" aria-label={`${course.title} 课时列表`}>
          {course.lessons.map((lesson) => (
            <a key={lesson.href} href={lesson.href} className="pl-catalog-card">
              <div className="pl-catalog-cover">
                <CourseCover id={lesson.coverId} />
              </div>
              <div className="pl-catalog-body">
                <div className="pl-catalog-meta-row">
                  <span className="pl-catalog-meta">
                    <span className="pl-pip" aria-hidden="true" />
                    {lesson.number}
                  </span>
                </div>
                <h2 className="pl-catalog-card-title">{lesson.title}</h2>
                <p className="pl-catalog-card-desc">{lesson.desc}</p>
                <div className="pl-catalog-card-foot">
                  <span>开始学习</span>
                  <ArrowRight size={14} />
                </div>
              </div>
            </a>
          ))}
        </section>
      </main>
    </div>
  );
}
