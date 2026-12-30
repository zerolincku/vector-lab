import { ArrowRight } from 'lucide-react';
import { COURSES, getCourseStats } from '@/data/courses';
import { CourseCover } from '@/components/studio/CourseCovers';
import { BrandMark } from '@/components/studio/BrandMark';
import { ThemeToggle } from '@/components/studio/ThemeToggle';
import { withBase } from '@/lib/url';

export function AtlasHome() {
  const totalPublished = COURSES.reduce((acc, c) => acc + getCourseStats(c).publishedCount, 0);
  const totalUpcoming = COURSES.reduce((acc, c) => acc + getCourseStats(c).upcomingCount, 0);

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

      <main className="pl-home-wrap pl-page-enter">
        <div className="pl-home-hero">
          <div>
            <div className="pl-home-eyebrow">
              <span className="pl-home-eyebrow-dot" aria-hidden="true" />
              交互式原理课程
            </div>
            <h1 className="pl-home-title">全部课程</h1>
            <p className="pl-home-sub">
              选择一门课程进入学习路线图，按由浅入深的顺序逐节交互学习。
            </p>
          </div>

          <div className="pl-home-metrics" aria-label="课程总览统计">
            <div className="pl-home-metric">
              <strong>{COURSES.length}</strong>
              <span>门课程</span>
            </div>
            <div className="pl-home-metric">
              <strong>{totalPublished}</strong>
              <span>节已上线</span>
            </div>
            <div className="pl-home-metric">
              <strong>{totalUpcoming}</strong>
              <span>节待上线</span>
            </div>
          </div>
        </div>

        <section className="pl-home-grid" aria-label="全部课程">
          {COURSES.map((course) => {
            const stats = getCourseStats(course);
            return (
              <a
                key={course.slug}
                href={course.href}
                className="pl-course-card"
                data-accent={course.accent}
              >
                <div className="pl-course-card-cover">
                  <CourseCover id={course.coverId} />
                </div>
                <div className="pl-course-card-body">
                  <span className="pl-course-card-eyebrow">{course.eyebrow}</span>
                  <h2 className="pl-course-card-title">{course.title}</h2>
                  <p className="pl-course-card-desc">{course.desc}</p>

                  <div className="pl-course-card-progress">
                    <div className="pl-course-progress-meta">
                      <span>
                        已上线 {stats.publishedCount} / {stats.total} 节
                      </span>
                      <span>
                        {stats.upcomingCount > 0 ? `${stats.upcomingCount} 节待上线` : '全部已上线'}
                      </span>
                    </div>
                    <div className="pl-progress-track" aria-hidden="true">
                      <div
                        className="pl-progress-fill"
                        data-accent={course.accent}
                        style={{ width: `${stats.pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="pl-course-stage-chips">
                    {course.stages.map((stage) => (
                      <span key={stage.id} className="pl-course-stage-chip">
                        {stage.title.split('：')[0]}
                      </span>
                    ))}
                  </div>

                  <div className="pl-course-card-foot">
                    <span>进入课程大纲（{stats.stageCount} 个阶段）</span>
                    <ArrowRight size={15} />
                  </div>
                </div>
              </a>
            );
          })}
        </section>
      </main>
    </div>
  );
}
