import type { ReactNode } from 'react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { useGetLeadQuery } from '../api/leadApi';
import { useLeadPermissions } from '../hooks/useLeadPermissions';

import { Button, PageHeader } from '../../shared/components/ui';
import { Drawer } from '../../shared/components/ui/drawer';

import { LeadPipeline } from '../components/Leadpipeline';
import { LeadActivityForm } from '../components/Leadactivityform';
import { LeadActivityTimeline } from '../components/Leadactivitytimeline';
import { OpportunityForm } from '../components/Opportunityform';
import { LeadOpportunitySection } from '../components/Leadopportunitysection';
import { LeadBoqEstimateSection } from '../components/Leadboqestimatesection';
import { LeadFollowUpSection } from '../components/Leadfollowupsection';
import { LeadSiteVisitSection } from '../components/Leadsitevisitsection';

import { TabItem, Tabs } from '../../clients/components/Tabs';
import { PlaceholderTab } from '../components/Placeholdertab';

function Row({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="py-2.5 border-b border-[--line] last:border-b-0 flex items-start justify-between gap-4">
      <span className="text-[12.5px] text-[--steel]">
        {label}
      </span>

      <span className="text-[13.5px] text-[--ink] text-right">
        {value ?? '—'}
      </span>
    </div>
  );
}

export function LeadDetailsPage() {
  const { leadId } = useParams<{ leadId: string }>();

  const id = Number(leadId);

  const navigate = useNavigate();

  const {
    data: lead,
    isLoading,
    error,
  } = useGetLeadQuery(id, {
    skip: !leadId || Number.isNaN(id),
  });

  const {
    canSeeLeadSource,
    canSeeCampaign,
  } = useLeadPermissions();

  const [activityDrawerOpen, setActivityDrawerOpen] =
    useState(false);

  const [opportunityDrawerOpen, setOpportunityDrawerOpen] =
    useState(false);

  if (isLoading) {
    return (
      <div className="p-6 lg:p-8 text-sm text-[--steel]">
        Loading lead…
      </div>
    );
  }

  if (error || !lead) {
    return (
      <div className="p-6 lg:p-8 text-sm text-[--rust]">
        Couldn't load this lead.
      </div>
    );
  }

  /*
   * ---------------------------------------------------------
   * HEADER ACTIONS
   * ---------------------------------------------------------
   */

  function handleCreateBoq() {
    navigate(`/company/crm/boqs/${id}/new?lead_id=${id}`);
  }

  function handleCreateEstimate() {
    navigate(`/company/crm/leads/${id}`);
  }

  function handleCreateProposal() {
    navigate(`/company/crm/leads/${id}/proposals`);
  }

  /*
   * ---------------------------------------------------------
   * TABS
   * ---------------------------------------------------------
   */

  const tabs: TabItem[] = [
    {
      key: 'details',
      label: 'Lead Details',

      content: (
        <div className="bg-white border border-[--line] rounded-xl px-5">
          <Row
            label="Email"
            value={lead.email}
          />

          <Row
            label="Inquiry type"
            value={
              <span className="capitalize">
                {lead.inquiry_type}
              </span>
            }
          />

          {canSeeLeadSource && (
            <Row
              label="Source"
              value={lead.source?.name}
            />
          )}

          {canSeeCampaign && (
            <Row
              label="Campaign"
              value={lead.campaign?.name}
            />
          )}

          <Row
            label="Assigned to"
            value={
              lead.assigned_to?.name ??
              'Unassigned'
            }
          />

          <Row
            label="Estimated value"
            value={
              lead.estimated_value != null
                ? `₹${lead.estimated_value}`
                : null
            }
          />

          <Row
            label="Existing client"
            value={
              lead.is_existing_client
                ? 'Yes'
                : 'No'
            }
          />

          {lead.converted_project_id && (
            <Row
              label="Converted project"
              value={`#${lead.converted_project_id}`}
            />
          )}

          <div className="py-3">
            <span className="block text-[12.5px] text-[--steel] mb-1">
              Notes
            </span>

            <p className="text-[13.5px] text-[--ink] whitespace-pre-wrap">
              {lead.notes || '—'}
            </p>
          </div>
        </div>
      ),
    },

    {
      key: 'activities',
      label: 'Activities Log List',

      content: (
        <div className="bg-white border border-[--line] rounded-xl p-5">
          <LeadActivityTimeline
            leadId={lead.id}
          />
        </div>
      ),
    },

    {
      key: 'follow_ups',
      label: 'Follow-ups',

      content: (
        <LeadFollowUpSection
          leadId={lead.id}
        />
      ),
    },

    {
      key: 'site_visits',
      label: 'Site Visits',

      content: (
        <LeadSiteVisitSection
          leadId={lead.id}
        />
      ),
    },

    {
      key: 'opportunities',
      label: 'Opportunities',

      content: (
        <LeadOpportunitySection
          leadId={lead.id}
        />
      ),
    },

    {
      key: 'boqs',
      label: "BOQ's",

      content: (
        <LeadBoqEstimateSection
          leadId={lead.id}
        />
      ),
    },

    {
      key: 'estimates',
      label: 'Estimates',

      content: (
        <div className="bg-white border border-[--line] rounded-xl p-5">
          <PlaceholderTab
            feature="Estimates"
            description="Estimates are generated from the BOQ."
          />
        </div>
      ),
    },

    {
      key: 'proposals',
      label: 'Proposals',

      content: (
        <div className="bg-white border border-[--line] rounded-xl p-5">
          <PlaceholderTab
            feature="Proposals"
            description="Proposals are generated from approved estimates."
          />
        </div>
      ),
    },

    {
      key: 'documents',
      label: 'Documents/Attachments',

      content: (
        <div className="bg-white border border-[--line] rounded-xl p-5">
          <PlaceholderTab
            feature="Documents & Attachments"
          />
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 lg:p-8 space-y-6">

      {/* Back */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 text-[12.5px] text-[--steel] hover:text-[--ink] transition-colors"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="w-4 h-4"
        >
          <path d="M15 18l-6-6 6-6" />
        </svg>

        Back
      </button>

      {/* Header */}
      <PageHeader
        title={lead.name}
        subtitle={`${lead.lead_code} · ${lead.phone}`}

        action={
          <div className="flex items-center gap-2 flex-wrap">

            {/* Opportunity */}
            <Button
              variant="secondary"
              onClick={() =>
                setOpportunityDrawerOpen(true)
              }
            >
              Create Opportunity
            </Button>

            {/* Activity */}
            <Button
              variant="secondary"
              onClick={() =>
                setActivityDrawerOpen(true)
              }
            >
              Log Activity
            </Button>

            {/* BOQ */}
            <Button
              variant="secondary"
              onClick={handleCreateBoq}
            >
              Create BOQ
            </Button>

            {/* Estimate */}
            <Button
              variant="secondary"
              onClick={handleCreateEstimate}
            >
              Create Estimate
            </Button>

            {/* Proposal */}
            <Button
              variant="primary"
              onClick={handleCreateProposal}
            >
              Create Proposal
            </Button>

          </div>
        }
      />

      {/* Pipeline */}
      <div className="bg-white border border-[--line] rounded-xl p-5">
        <LeadPipeline lead={lead} />
      </div>

      {/* Tabs */}
      <Tabs
        tabs={tabs}
        defaultKey="details"
      />

      {/* Activity Drawer */}
      <Drawer
        open={activityDrawerOpen}
        onClose={() =>
          setActivityDrawerOpen(false)
        }
        title="Add Lead Activity"
        description="Log a call, meeting, site visit, or other interaction for this lead."
      >
        <LeadActivityForm
          leadId={lead.id}
          onSaved={() =>
            setActivityDrawerOpen(false)
          }
          onCancel={() =>
            setActivityDrawerOpen(false)
          }
        />
      </Drawer>

      {/* Opportunity Drawer */}
      <Drawer
        open={opportunityDrawerOpen}
        onClose={() =>
          setOpportunityDrawerOpen(false)
        }
        title="Create Opportunity"
        description="Track pricing, probability, and stage for this deal."
      >
        <OpportunityForm
          leadId={lead.id}
          onSaved={() =>
            setOpportunityDrawerOpen(false)
          }
          onCancel={() =>
            setOpportunityDrawerOpen(false)
          }
        />
      </Drawer>

    </div>
  );
}