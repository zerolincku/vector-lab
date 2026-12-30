import { useState } from 'react';
import { ArrowLeft, ArrowRight, Clock, Lock, Play } from 'lucide-react';
import { getCourseBySlug, getCourseStats } from '@/data/courses';
import { CourseCover } from '@/components/studio/CourseCovers';
import { BrandMark } from '@/components/studio/BrandMark';
import { ThemeToggle } from '@/components/studio/ThemeToggle';
import { withBase } from '@/lib/url';

export function CourseLessonsPage({ slug }: { slug: string }) {
  const course = getCourseBySlug(slug);
  const stats = getCourseStats(course);
  const [onlyPublished, setOnlyPublished] = useState(false);
  const [lockedNotice, setLockedNotice] = useState<{ id: string; title: string } | null>(null);

  const visibleStages = course.stages
    .map((stage) => ({
      ...stage,
      visibleLessons: onlyPublished
        ? stage.lessons.filter((lesson) => lesson.status === 'published')
        : stage.lessons,
    }))
    .filter((stage) => stage.visibleLessons.length > 0);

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
            <span className="pl-scope-cur">{course.title} · 学习路线</span>
          </div>
        </div>
        <div className="pl-topbar-right">
          <ThemeToggle />
        </div>
      </header>

      <div className="pl-page-enter">
        <section
          className="pl-syllabus-hero"
          data-accent={course.accent}
          aria-label={`${course.title} 课程概览`}
        >
          <div className="pl-syllabus-hero-inner">
            <div>
              <a className="pl-syllabus-back" href={withBase('/')}>
                <ArrowLeft size={13} />
                <span>返回全部课程</span>
              </a>
              <div className="pl-syllabus-eyebrow">{course.eyebrow} · 课程大纲</div>
              <h1 className="pl-syllabus-title">{course.title} 学习路线</h1>
              <p className="pl-syllabus-desc">{course.desc}</p>

              <div className="pl-syllabus-actions">
                {stats.firstPublished?.href ? (
                  <a href={stats.firstPublished.href} className="pl-btn pl-btn--primary">
                    <Play size={13} />
                    <span>
                      从第 {stats.firstPublished.number} 节开始：{stats.firstPublished.title}
                    </span>
                  </a>
                ) : null}

                <div className="pl-syllabus-stat-row">
                  <span className="pl-syllabus-stat">
                    已上线 <strong>{stats.publishedCount}</strong>
                  </span>
                  <span className="pl-syllabus-stat">
                    待上线 <strong>{stats.upcomingCount}</strong>
                  </span>
                  <span className="pl-syllabus-stat">
                    阶段 <strong>{stats.stageCount}</strong>
                  </span>
                </div>
              </div>
            </div>

            <div className="pl-syllabus-preview-card">
              <div className="pl-syllabus-preview-art">
                <CourseCover id={course.coverId} />
              </div>
              <div className="pl-syllabus-preview-meta">
                <div className="pl-syllabus-preview-meta-row">
                  <span>上线进度</span>
                  <strong>
                    {stats.publishedCount} / {stats.total}（{stats.pct}%）
                  </strong>
                </div>
                <div className="pl-progress-track" aria-hidden="true">
                  <div
                    className="pl-progress-fill"
                    data-accent={course.accent}
                    style={{ width: `${stats.pct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="pl-syllabus-body" data-accent={course.accent}>
          <aside className="pl-stage-nav" aria-label="学习阶段目录">
            <div className="pl-stage-nav-head">
              <span>阶段目录</span>
              <span style={{ fontFamily: 'var(--pl-font-mono)', color: 'var(--pl-ink-muted)' }}>
                {course.stages.length}
              </span>
            </div>

            <nav className="pl-stage-nav-list">
              {course.stages.map((stage) => {
                const readyCount = stage.lessons.filter((l) => l.status === 'published').length;
                return (
                  <a key={stage.id} href={`#${stage.id}`} className="pl-stage-nav-item">
                    <span className="pl-stage-nav-top">
                      <span>{stage.index}</span>
                      <span>
                        {readyCount}/{stage.lessons.length}
                      </span>
                    </span>
                    <span className="pl-stage-nav-title">{stage.title}</span>
                  </a>
                );
              })}
            </nav>

            {stats.upcomingCount > 0 ? (
              <div className="pl-stage-nav-filter">
                <div className="pl-seg" style={{ width: '100%' }}>
                  <button
                    type="button"
                    className="pl-seg-btn"
                    style={{ flex: 1 }}
                    data-active={!onlyPublished}
                    onClick={() => setOnlyPublished(false)}
                  >
                    全部 ({stats.total})
                  </button>
                  <button
                    type="button"
                    className="pl-seg-btn"
                    style={{ flex: 1 }}
                    data-active={onlyPublished}
                    onClick={() => setOnlyPublished(true)}
                  >
                    已上线 ({stats.publishedCount})
                  </button>
                </div>
              </div>
            ) : null}
          </aside>

          <main className="pl-stages-col" aria-label={`${course.title} 小节列表`}>
            {lockedNotice ? (
              <div className="pl-locked-banner" role="status" aria-live="polite">
                <Lock size={15} style={{ flexShrink: 0 }} />
                <span>
                  「<strong>{lockedNotice.title}</strong>」当前为<strong>待上线</strong>
                  状态，正在制作交互动画，暂不可打开。你可以先学习上方已上线的章节内容。
                </span>
              </div>
            ) : null}

            {visibleStages.map((stage) => {
              const readyCount = stage.lessons.filter((l) => l.status === 'published').length;
              return (
                <section key={stage.id} id={stage.id} className="pl-stage-section">
                  <div className="pl-stage-header">
                    <div>
                      <div className="pl-stage-index">{stage.index}</div>
                      <h2 className="pl-stage-title">{stage.title}</h2>
                      <p className="pl-stage-desc">{stage.desc}</p>
                    </div>
                    <span className="pl-stage-badge">
                      已上线 {readyCount} / {stage.lessons.length}
                    </span>
                  </div>

                  <div className="pl-lesson-timeline">
                    {stage.visibleLessons.map((lesson) => {
                      const isPublished = lesson.status === 'published' && Boolean(lesson.href);
                      const isLockedSelected = lockedNotice?.id === lesson.id;

                      return (
                        <div key={lesson.id} className="pl-lesson-item">
                          <div className="pl-lesson-rail" aria-hidden="true">
                            <span className="pl-lesson-node" data-status={lesson.status}>
                              {isPublished ? lesson.number : <Lock size={12} />}
                            </span>
                          </div>

                          {isPublished && lesson.href ? (
                            <a
                              href={lesson.href}
                              className={
                                lesson.coverId
                                  ? 'pl-lesson-row pl-lesson-row--with-thumb'
                                  : 'pl-lesson-row'
                              }
                            >
                              {lesson.coverId ? (
                                <div className="pl-lesson-thumb">
                                  <CourseCover id={lesson.coverId} />
                                </div>
                              ) : null}

                              <div className="pl-lesson-main">
                                <div className="pl-lesson-meta-line">
                                  <span className="pl-lesson-code">第 {lesson.number} 节</span>
                                  {lesson.prerequisite ? (
                                    <span className="pl-lesson-prereq">
                                      前置：{lesson.prerequisite}
                                    </span>
                                  ) : null}
                                </div>
                                <h3 className="pl-lesson-title">{lesson.title}</h3>
                                <p className="pl-lesson-desc">{lesson.desc}</p>
                                <div className="pl-lesson-tags">
                                  {lesson.tags.map((tag) => (
                                    <span key={tag} className="pl-lesson-tag">
                                      {tag}
                                    </span>
                                  ))}
                                </div>
                              </div>

                              <div className="pl-lesson-action">
                                <span className="pl-lesson-cta">
                                  <span>开始学习</span>
                                  <ArrowRight size={13.5} />
                                </span>
                              </div>
                            </a>
                          ) : (
                            <button
                              type="button"
                              aria-disabled="true"
                              data-selected={isLockedSelected}
                              className="pl-lesson-row pl-lesson-row--locked"
                              title="待上线：正在制作交互动画，暂不可打开"
                              onClick={() =>
                                setLockedNotice({ id: lesson.id, title: lesson.title })
                              }
                            >
                              <div className="pl-lesson-main">
                                <div className="pl-lesson-meta-line">
                                  <span className="pl-lesson-code">第 {lesson.number} 节</span>
                                  <span className="pl-lesson-status pl-lesson-status--soon">
                                    <Clock size={11} />
                                    待上线
                                  </span>
                                  {lesson.prerequisite ? (
                                    <span className="pl-lesson-prereq">
                                      前置：{lesson.prerequisite}
                                    </span>
                                  ) : null}
                                </div>
                                <h3 className="pl-lesson-title">{lesson.title}</h3>
                                <p className="pl-lesson-desc">{lesson.desc}</p>
                                <div className="pl-lesson-tags">
                                  {lesson.tags.map((tag) => (
                                    <span key={tag} className="pl-lesson-tag">
                                      {tag}
                                    </span>
                                  ))}
                                </div>
                                {isLockedSelected ? (
                                  <div className="pl-lesson-locked-note">
                                    该小节正在制作中，暂不可打开（{lesson.etaHint ?? '待上线'}）
                                  </div>
                                ) : null}
                              </div>

                              <div className="pl-lesson-action">
                                <span className="pl-lesson-cta pl-lesson-cta--locked">
                                  <Lock size={12.5} />
                                  <span>待上线</span>
                                </span>
                              </div>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </main>
        </div>
      </div>
    </div>
  );
}
