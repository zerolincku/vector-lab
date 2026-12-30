import type { CoverId } from '@/components/studio/CourseCovers';
import { withBase } from '@/lib/url';

export interface LessonMeta {
  number: string;
  title: string;
  desc: string;
  href: string;
  coverId: CoverId;
}

export interface CourseMeta {
  slug: string;
  title: string;
  desc: string;
  href: string;
  coverId: CoverId;
  lessons: LessonMeta[];
}

export const COURSES: CourseMeta[] = [
  {
    slug: 'kubernetes',
    title: 'Kubernetes',
    desc: '通过因果同步的矢量动画，理解声明式控制平面与请求数据面，轻松迈过容器编排入门门槛。',
    href: withBase('/kubernetes/'),
    coverId: 'course-k8s',
    lessons: [
      {
        number: '第 1 节',
        title: '声明式与调谐循环',
        desc: '看懂 kube-apiserver、etcd、控制器与调度器如何按信号到达顺序协作，完成扩容、宕机自愈与滚动更新。',
        href: withBase('/kubernetes/01-reconcile-loop/'),
        coverId: 'k8s-01',
      },
      {
        number: '第 2 节',
        title: 'Service 与请求数据面',
        desc: '追踪一次请求如何经过域名解析、健康名单与内核态地址改写到达后端 Pod，亲手点击模拟故障摘除。',
        href: withBase('/kubernetes/02-service-traffic/'),
        coverId: 'k8s-02',
      },
    ],
  },
  {
    slug: 'calculus',
    title: '微积分',
    desc: '用可拖拽的双坐标系与 20 倍光学放大镜，把导数、积分与微积分基本定理变成直观的几何画面。',
    href: withBase('/calculus/'),
    coverId: 'course-calc',
    lessons: [
      {
        number: '第 1 节',
        title: '导数的本质：割线到切线',
        desc: '拖动曲线上的切点与增量，配合 20 倍光学放大镜与联动导数图，一眼看懂瞬时变化率与极值点。',
        href: withBase('/calculus/01-derivative-intuition/'),
        coverId: 'calc-01',
      },
      {
        number: '第 2 节',
        title: '定积分与微积分基本定理',
        desc: '用动态矩形细分与正负面积抵消理解净累积量，拖动积分边界观察累积面积函数斜率的变化。',
        href: withBase('/calculus/02-riemann-integral/'),
        coverId: 'calc-02',
      },
    ],
  },
];

export function getCourseBySlug(slug: string): CourseMeta {
  return COURSES.find((c) => c.slug === slug) ?? COURSES[0];
}
