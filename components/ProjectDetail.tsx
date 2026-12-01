import Link from "next/link";
import { Project, ProjectImage } from "@/data/portfolio";
import { getMedia } from "@/data/media";
import ProjectGallery, { GalleryGroup } from "@/components/ProjectGallery";
import TypewriterBottom from "@/components/TypewriterBottom";

interface ProjectDetailProps {
  project: Project;
  basePath: "architecture" | "photography";
}

const sectionLabel =
  (basePath: string) =>
  (basePath === "architecture" ? "Architecture / Design" : "Photography");

function getYoutubeEmbedUrl(url: string, autoplay = false): string | null {
  let embedUrl: string | null = null;

  try {
    const parsed = new URL(url);
    if (parsed.hostname === "youtu.be") {
      const id = parsed.pathname.replace(/^\//, "");
      embedUrl = id ? `https://www.youtube.com/embed/${id}` : null;
    } else if (parsed.hostname.includes("youtube.com")) {
      const id = parsed.searchParams.get("v");
      if (id) embedUrl = `https://www.youtube.com/embed/${id}`;
      const embedMatch = parsed.pathname.match(/^\/embed\/([^/]+)/);
      if (embedMatch) embedUrl = `https://www.youtube.com/embed/${embedMatch[1]}`;
    }
  } catch {
    return null;
  }

  if (!embedUrl) return null;

  if (autoplay) {
    const params = new URLSearchParams({
      autoplay: "1",
      mute: "1",
      playsinline: "1",
    });
    embedUrl = `${embedUrl}?${params.toString()}`;
  }

  return embedUrl;
}

export default function ProjectDetail({ project, basePath }: ProjectDetailProps) {
  const backLabel = `Back to ${sectionLabel(basePath)}`;
  const backHref = `/${basePath}`;
  const youtubeEmbedUrl = project.youtubeUrl
    ? getYoutubeEmbedUrl(project.youtubeUrl, project.youtubeAutoplay)
    : null;

  const toItem = (img: ProjectImage, n: number) => ({
    ...getMedia(img.src),
    caption: img.caption,
    alt: img.caption || `${project.title} image ${n}`,
  });
  let n = 0;
  const galleryGroups: GalleryGroup[] = project.imageGroups?.length
    ? project.imageGroups.map((group) => ({
        title: group.title,
        grid: true,
        items: group.images.map((img) => toItem(img, ++n)),
      }))
    : [{ items: project.images.map((img) => toItem(img, ++n)) }];

  return (
    <article
      className={`project-detail max-md:min-w-0 max-md:overflow-x-hidden ${project.slug === "buffalo-bull-sheet" ? "project-detail--buffalo-bull-sheet" : ""} ${project.slug === "boy" ? "project-detail--boy" : ""} ${project.slug === "ponderosa" ? "project-detail--ponderosa" : ""} ${project.slug === "role-models" ? "project-detail--role-models" : ""} ${project.slug === "drawing-estrangement" ? "project-detail--drawing-estrangement" : ""} ${project.slug === "steel-and-cable" ? "project-detail--steel-and-cable" : ""} ${project.slug === "sonic-storage" ? "project-detail--sonic-storage" : ""} ${project.slug === "resonant-ground" ? "project-detail--resonant-ground" : ""} ${project.slug === "braeside" ? "project-detail--braeside" : ""} ${project.slug === "braeside-icon" ? "project-detail--braeside-icon" : ""} ${project.slug === "oberon" ? "project-detail--oberon" : ""}`}
    >
      {project.slug !== "oberon" && (
        <h1 className="project-detail__title max-md:break-words">{project.title}</h1>
      )}
      {project.slug === "oberon" && (
        <TypewriterBottom
          text={
            Array.isArray(project.description)
              ? project.description.join("/")
              : project.description
          }
          youtubeEmbedUrl={
            project.youtubeUrl
              ? getYoutubeEmbedUrl(project.youtubeUrl, true)
              : null
          }
        />
      )}
      {project.slug !== "oberon" && (
        <>
          {Array.isArray(project.description) ? (
            project.description.map((paragraph, i) => (
              <p key={i} className="project-detail__description">
                {paragraph}
              </p>
            ))
          ) : (
            <p className="project-detail__description">{project.description}</p>
          )}
        </>
      )}

      {project.metadata &&
        project.slug !== "oberon" &&
        Object.keys(project.metadata).length > 0 && (
        <dl className="project-detail__metadata">
          {project.metadata.year && project.slug !== "oberon" && (
            <>
              <dt>Year</dt>
              <dd>{project.metadata.year}</dd>
            </>
          )}
          {project.metadata.location && (
            <>
              <dt>Location</dt>
              <dd>{project.metadata.location}</dd>
            </>
          )}
          {project.metadata.role && (
            <>
              <dt>Role</dt>
              <dd>{project.metadata.role}</dd>
            </>
          )}
          {project.metadata.tools && (
            <>
              <dt>Tools</dt>
              <dd>{project.metadata.tools}</dd>
            </>
          )}
          {project.metadata.collaborators && (
            <>
              <dt>Collaborators</dt>
              <dd>{project.metadata.collaborators}</dd>
            </>
          )}
        </dl>
      )}

      {youtubeEmbedUrl && project.slug !== "oberon" && (
        <div className="project-detail__video">
          <div className="project-detail__video-frame">
            <iframe
              src={youtubeEmbedUrl}
              title={`${project.title} video`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
        </div>
      )}

      {project.slug !== "oberon" && <ProjectGallery groups={galleryGroups} />}

      {project.slug !== "oberon" && (
        <p className="project-detail__back">
          <Link href={backHref}>{backLabel}</Link>
        </p>
      )}
    </article>
  );
}
