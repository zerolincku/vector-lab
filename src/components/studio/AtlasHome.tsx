import { ArrowRight } from 'lucide-react';
import { COURSES } from '@/data/courses';
import { CourseCover } from '@/components/studio/CourseCovers';
import { BrandMark } from '@/components/studio/BrandMark';
import { ThemeToggle } from '@/components/studio/ThemeToggle';
import { withBase } from '@/lib/url';

export function AtlasHome() {
  return (
    <div className="pl-catalog-shell">
      <header className="pl-topbar pl-topbar--sticky" style={{ gridTemplateColumns: '1fr auto' }}>
        <div className="pl-topbar-left">
          <a href={withBase('/')} className="pl-brand-mark">
            <BrandMark size={26} />
            <span>VectorLab</span>
          </a>
        </div>
        <div className="pl-topbar-right">
          <ThemeToggle />
        </div>
      </header>

      <div className="ak-hero-grid pl-catalog-grid-bg" aria-hidden="true" />

      <main className="pl-catalog-wrap">
        <div className="pl-catalog-head">
          <h1 className="pl-catalog-title">全部课程</h1>
          <p className="pl-catalog-sub">选择一门课程，进入章节列表逐节交互学习。</p>
        </div>

        <section className="pl-catalog-grid" aria-label="全部课程">
          {COURSES.map((course) => (
            <a key={course.slug} href={course.href} className="pl-catalog-card">
              <div className="pl-catalog-cover">
                <CourseCover id={course.coverId} />
              </div>
              <div className="pl-catalog-body">
                <div className="pl-catalog-meta-row">
                  <span className="pl-catalog-meta">
                    <span className="pl-pip" aria-hidden="true" />共 {course.lessons.length} 节课时
                  </span>
                </div>
                <h2 className="pl-catalog-card-title">{course.title}</h2>
                <p className="pl-catalog-card-desc">{course.desc}</p>
                <div className="pl-catalog-card-foot">
                  <span>查看课时</span>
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
