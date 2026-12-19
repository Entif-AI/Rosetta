---
{
  'slug': 'projects',
  'title': 'Unified Cognitive Architecture',
  'eyebrow': 'Entif Projects',
  'description': 'Entif’s Unified Cognitive Architecture brings together research and software for machine learning, persistent memory, distributed reasoning and human governance.',
  'status': 'published',
  'updated': '2026-12-19',
  'showcase':
    {
      'hero':
        {
          'eyebrow': 'Entif Projects',
          'title': 'Unified Cognitive Architecture',
          'description': 'Replacing a model should not require an organization to relearn everything it established with the old one. We are developing an architecture in which the knowledge an agent acquires belongs to the system it works in, independent of the model it happens to use.',
          'supportingText': 'The people who rely on that knowledge should be able to take it with them when they change providers.',
          'ctaLabel': 'Explore the architecture',
          'ctaTarget': '#uca-architecture',
          'agencyLabel': 'Human agency',
          'agencyCaption': 'Design objective',
        },
      'stakesIntro':
        {
          'eyebrow': 'Architectural problems',
          'headline': 'What gets lost',
          'emphasis': 'when agents hand off work?',
          'description': 'A model receives a summary of a conversation in which it never participated. Someone has already decided what was worth keeping. The facts it receives might be accurate, but without their sources and qualifications the model has little basis for deciding how to use them.',
        },
      'stakes':
        [
          {
            'id': 'insight',
            'headline': 'Repeated work',
            'description': 'An agent that cannot recover a prior investigation must repeat work it already completed.',
          },
          {
            'id': 'meaning',
            'headline': 'Loss of provenance',
            'description': 'An agent summarizing a conversation can turn a hypothesis into a fact simply by omitting the words that qualified it.',
          },
          {
            'id': 'mistakes',
            'headline': 'Persistent errors',
            'description': 'Correcting a source document leaves its outdated derivatives intact unless the systems that depend on it identify the change.',
          },
          {
            'id': 'authority',
            'headline': 'Unauthorized action',
            'description': 'Granting an agent access to a tool gives it the ability to affect systems on someone else’s behalf. Its mandate needs to be defined separately.',
          },
          {
            'id': 'concentration',
            'headline': 'Dependence on providers',
            'description': 'Knowledge retained exclusively by a single provider becomes difficult to transfer when users change platforms.',
          },
        ],
      'pivot':
        {
          'eyebrow': 'Design objective',
          'headline': 'Knowledge that survives',
          'emphasis': 'a change of model',
          'description': 'A scientist reading a colleague’s work has access to the results, the methods and the evidence without having to repeat the entire experiment. We want intelligent machines to participate in that same cumulative process, with the means to check and revise what they inherit.',
        },
      'architecture':
        {
          'eyebrow': 'System explorer',
          'headline': 'The seven systems',
          'description': 'The systems address different stages of acquiring, retaining and using knowledge. Select a system for details.',
          'systems':
            [
              {
                'id': 'rosetta',
                'name': 'Rosetta',
                'promise': 'Semantic interoperability',
                'category': 'Open protocol',
                'detail': 'Rosetta defines a shared representation for knowledge and action, distinguishing observations from interpretations and recording provenance, rights and transformations.',
                'principle': 'Independent implementations can exchange information using the same representational contracts.',
                'projectSlug': 'rosetta',
                'headline': 'Representing meaning',
              },
              {
                'id': 'bilqis',
                'name': 'Bilqis',
                'promise': 'Developmental learning',
                'category': 'Model research',
                'detail': 'Bilqis investigates whether giving a model structured semantic relationships during development reduces the computation required to learn those relationships from data.',
                'principle': 'Comparisons with conventional learning test whether the added structure improves relational and compositional generalization.',
                'projectSlug': 'bilqis',
                'headline': 'Learning from semantic structure',
              },
              {
                'id': 'gnosis',
                'name': 'GNOSIS',
                'promise': 'Reusable computation',
                'category': 'Cognitive runtime',
                'detail': 'GNOSIS retains the results of computations alongside the information on which they depend. When a dependency changes, the graph identifies which parts of that work need to be reevaluated.',
                'principle': 'Unchanged dependencies allow previously validated computation to be reused.',
                'headline': 'Reusing prior computation',
              },
              {
                'id': 'akasha',
                'name': 'Akasha',
                'promise': 'Persistent memory',
                'category': 'Memory architecture',
                'detail': 'Akasha maintains memory and procedures across agents and models, tracing them back to the sources from which they were derived. That lineage is essential when a source is corrected or revoked.',
                'principle': 'Graph representations must remain reconstructible from their authoritative records.',
                'projectSlug': 'akasha',
                'headline': 'Maintaining memory across sessions',
              },
              {
                'id': 'codito',
                'name': 'Codito',
                'promise': 'Cognitive orchestration',
                'category': 'Cognitive composition',
                'detail': 'Codito studies the orchestration of cognitive work across the architecture. Its metacognitive atlas relates the evidence behind decisions to other work that depends on them, preserving disagreement among participants.',
                'principle': 'The design supports coordination among cognitive participants with different perspectives.',
                'projectSlug': 'codito',
                'headline': 'Coordinating cognitive work',
              },
              {
                'id': 'indranet',
                'name': 'IndraNet',
                'promise': 'Distributed cooperation',
                'category': 'Network architecture',
                'detail': 'IndraNet defines cooperation among independently governed participants, called Jewels, which exchange knowledge with its qualifications across digital and physical contexts.',
                'principle': 'Participants retain their own identities, rights and operating boundaries.',
                'projectSlug': 'indranet',
                'headline': 'Exchange among independent participants',
              },
              {
                'id': 'guard-tripwire',
                'name': 'Guard / TripWire',
                'promise': 'Authorization and intervention',
                'category': 'Safety architecture',
                'detail': 'Guard governs the authority under which agents act. TripWire provides a separate avenue for intervention when an agent’s own safeguards fail.',
                'principle': 'Authorization to act remains separate from the generation of a recommendation.',
                'headline': 'Governing actions',
              },
            ],
        },
      'responsesIntro':
        {
          'eyebrow': 'Research and design',
          'headline': 'From research questions to architectural requirements',
          'description': 'Several of our papers concern problems that arise when intelligence is treated as something that exists in isolation from the institutions and systems it serves. Those questions also inform the architecture.',
        },
      'responses':
        [
          {
            'id': 'meaning',
            'etrIds': ['ETR-2026-01', 'ETR-2026-04'],
            'question': 'Semantic continuity',
            'concern': 'A translation that omits a qualification changes what a recipient understands from the original statement.',
            'response': 'Rosetta represents source and interpretation separately so transformations remain traceable. Bilqis investigates how a model learns the underlying relationships.',
            'contributors': ['Rosetta', 'Bilqis'],
          },
          {
            'id': 'inheritance',
            'etrIds': [],
            'question': 'Validity of inherited knowledge',
            'concern': 'Reusing an earlier answer without its assumptions makes it difficult to determine whether it applies to a new problem.',
            'response': 'GNOSIS retains the conditions under which prior computation remains valid. Rosetta records the provenance of the resulting knowledge.',
            'contributors': ['GNOSIS', 'Rosetta'],
          },
          {
            'id': 'memory',
            'etrIds': [],
            'question': 'Correction of persistent memory',
            'concern': 'An obsolete procedure derived from a corrected record can continue guiding an agent’s actions.',
            'response': 'Source lineage identifies which persistent records and computations need correction or invalidation.',
            'contributors': ['Akasha', 'GNOSIS'],
          },
          {
            'id': 'authority',
            'etrIds': ['ETR-2026-02', 'ETR-2026-07'],
            'question': 'Delegated authority',
            'concern': 'An agent with access to an account may be technically capable of spending money beyond the amount its operator approved.',
            'response': 'The design requires explicit authorization for consequential actions and a means of intervention independent of the agent.',
            'contributors': ['Guard', 'TripWire'],
          },
          {
            'id': 'concentration',
            'etrIds': [],
            'question': 'Control of shared knowledge',
            'concern': 'Organizations that cannot export what their agents learned depend on the original provider to retain access to that knowledge.',
            'response': 'Reusable computations and independent participants provide a basis for exchanging knowledge without a common owner.',
            'contributors': ['GNOSIS', 'IndraNet'],
          },
          {
            'id': 'culture',
            'etrIds': [],
            'question': 'Inherited norms and procedures',
            'concern': 'Agents that inherit procedures may reproduce another system’s assumptions without knowing where they originated.',
            'response': 'The architecture preserves the sources of inherited procedures, competing interpretations and the scope of each participant’s authority.',
            'contributors': ['Codito', 'Akasha', 'Rosetta', 'Guard'],
          },
        ],
      'scenario':
        {
          'eyebrow': 'Example application',
          'headline': 'Planning for a storm',
          'description': 'Suppose a city receives a severe weather warning. Its weather stations disagree about local conditions, some of its maps are out of date, and emergency services need to decide which neighborhoods to evacuate.',
          'steps':
            [
              {
                'systemId': 'indranet',
                'description': 'Receives observations from weather stations and other independent sources.',
              },
              {
                'systemId': 'rosetta',
                'description': 'Records who supplied each reading and distinguishes it from an inference.',
              },
              {
                'systemId': 'bilqis',
                'description': 'Interprets the relationships between readings, locations and conditions.',
              },
              {
                'systemId': 'gnosis',
                'description': 'Reuses calculations whose inputs remain valid and reevaluates changed inputs.',
              },
              {
                'systemId': 'akasha',
                'description': 'Retrieves earlier observations, revised maps and corrections.',
              },
              {
                'systemId': 'codito',
                'description': 'Relates alternative response plans to the available evidence.',
              },
              {
                'systemId': 'guard-tripwire',
                'description': 'Checks who may authorize the response and allows independent intervention.',
              },
            ],
          'conclusion': 'City officials make the decision with access to the competing recommendations and the evidence behind them.',
        },
      'closing':
        {
          'eyebrow': 'Further reading',
          'headline': 'Research behind',
          'emphasis': 'the architecture',
          'description': 'Read the research that informs the architecture.',
          'supportingText': 'Project pages describe the current scope of each system.',
          'ctaLabel': 'Back to architecture overview',
          'ctaTarget': '#uca-hero',
        },
    },
}
---
