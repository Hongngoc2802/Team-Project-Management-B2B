import { Link, useParams } from "react-router-dom";
import { LayoutGrid } from "lucide-react";

import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import ProjectAnalytics from "@/components/workspace/project/project-analytics";
import ProjectHeader from "@/components/workspace/project/project-header";
import TaskTable from "@/components/workspace/task/task-table";
import AITaskGenerator from "@/components/workspace/ai-task-generator";

const ProjectDetails = () => {
  const { workspaceId, projectId } = useParams<{
    workspaceId: string;
    projectId: string;
  }>();

  return (
    <div className="w-full space-y-6 py-4 md:pt-3">
      <ProjectHeader />
      <div className="space-y-5">
        <ProjectAnalytics />
        <Separator />
        {workspaceId && projectId && (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <AITaskGenerator workspaceId={workspaceId} projectId={projectId} />
            <Button asChild variant="outline" size="sm">
              <Link to={`/workspace/${workspaceId}/project/${projectId}/board`}>
                <LayoutGrid className="mr-1 h-4 w-4" /> Board view
              </Link>
            </Button>
          </div>
        )}
        <TaskTable />
      </div>
    </div>
  );
};

export default ProjectDetails;
