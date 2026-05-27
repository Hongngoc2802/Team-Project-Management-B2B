import { useParams, Link } from "react-router-dom";
import { LayoutList } from "lucide-react";

import Board from "@/components/workspace/board/board";
import AITaskGenerator from "@/components/workspace/ai-task-generator";
import ProjectHeader from "@/components/workspace/project/project-header";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

const ProjectBoard = () => {
  const { workspaceId, projectId } = useParams<{
    workspaceId: string;
    projectId: string;
  }>();

  if (!workspaceId || !projectId) return null;

  return (
    <div className="w-full space-y-6 py-4 md:pt-3">
      <ProjectHeader />

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Board</h2>
        <div className="flex items-center gap-2">
          <AITaskGenerator workspaceId={workspaceId} projectId={projectId} />
          <Button asChild variant="outline" size="sm">
            <Link to={`/workspace/${workspaceId}/project/${projectId}`}>
              <LayoutList className="mr-1 h-4 w-4" /> List view
            </Link>
          </Button>
        </div>
      </div>
      <Separator />
      <Board workspaceId={workspaceId} projectId={projectId} />
    </div>
  );
};

export default ProjectBoard;
